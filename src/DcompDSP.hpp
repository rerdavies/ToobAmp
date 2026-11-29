/*
 *   Copyright (c) 2026 Robin E. R. Davies
 *   All rights reserved.

 *   Permission is hereby granted, free of charge, to any person obtaining a copy
 *   of this software and associated documentation files (the "Software"), to deal
 *   in the Software without restriction, including without limitation the rights
 *   to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 *   copies of the Software, and to permit persons to whom the Software is
 *   furnished to do so, subject to the following conditions:

 *   The above copyright notice and this permission notice shall be included in all
 *   copies or substantial portions of the Software.

 *   THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 *   IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 *   FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 *   AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 *   LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 *   OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 *   SOFTWARE.
 */

#pragma once
#include <cmath>
#include <algorithm>
#include <complex>

namespace dcomp
{
    /**
     * Direct Form II Transposed Biquad Filter
     */
    class DirectBiquad
    {
    public:
        DirectBiquad() = default;

        void setCoefficients(float inB0, float inB1, float inB2, float inA1, float inA2) noexcept
        {
            b0 = inB0;
            b1 = inB1;
            b2 = inB2;
            a1 = inA1;
            a2 = inA2;
        }

        void reset() noexcept
        {
            s1 = 0.0f;
            s2 = 0.0f;
        }

        inline float process(float x) noexcept
        {
            // Transposed Direct Form II: superior numerical stability with 32-bit float
            const float y = b0 * x + s1;
            s1 = b1 * x - a1 * y + s2;
            s2 = b2 * x - a2 * y;
            return y;
        }

    private:
        float b0 = 1.0f, b1 = 0.0f, b2 = 0.0f;
        float a1 = 0.0f, a2 = 0.0f;
        float s1 = 0.0f, s2 = 0.0f;
    };

    /**
     * 2nd-Order Butterworth Low-Pass (RBJ Cookbook)
     */
    class ButterworthLowpass
    {
    public:
        ButterworthLowpass() = default;

        void setCutoff(float cutoffHz, float sampleRate) noexcept
        {
            const float omega = 2.0f * 3.14159265358979323846f * cutoffHz / sampleRate;
            const float sinOmega = std::sin(omega);
            const float cosOmega = std::cos(omega);
            const float alpha = sinOmega * 0.70710678f; // Q = 1/sqrt(2)

            const float a0 = 1.0f + alpha;
            const float invA0 = 1.0f / a0;

            b0 = (0.5f * (1.0f - cosOmega)) * invA0;
            b1 = (1.0f - cosOmega) * invA0;
            b2 = (0.5f * (1.0f - cosOmega)) * invA0;
            a1 = (-2.0f * cosOmega) * invA0;
            a2 = (1.0f - alpha) * invA0;
        }

        void reset() noexcept
        {
            s1 = 0.0f;
            s2 = 0.0f;
        }

        inline float process(float x) noexcept
        {
            const float y = b0 * x + s1;
            s1 = b1 * x - a1 * y + s2;
            s2 = b2 * x - a2 * y;
            return y;
        }

    private:
        float b0 = 1.0f, b1 = 0.0f, b2 = 0.0f;
        float a1 = 0.0f, a2 = 0.0f;
        float s1 = 0.0f, s2 = 0.0f;
    };

    /**
     * Complete DynaComp Compressor DSP Engine
     *
     * Signal flow (the envelope generator is fed from the OTA *output*, so the
     * circuit is a feedback compressor):
     *
     *   in -> pre-OTA RC network -> OTA (gain set by Iabc) -> 10 kHz LPF -> out
     *                                  ^                           |
     *                                  |                           v
     *                              Iabc  <-- Q2 <-- C5 <-- envelope detector (Q4/Q5)
     *
     * Envelope generator (Q3/Q4/Q5/C5/R3):
     *   - C5 (10uF) is charged from the 9V rail through R3 (150k originally), an RC time
     *     constant of 1.5s. This is the release. It is exponential, not constant-rate.
     *     The release control changes R3.
     *   - Whenever the OTA output exceeds the Q4/Q5 conduction threshold (0.7V at
     *     the detector, which corresponds to kThreshold at the OTA output), Q4/Q5
     *     drain charge from C5. The drain current grows with the excess. This is the attack.
     *
     * Gain control:
     *   - C5's voltage is buffered by Q2 (emitter follower) and converted to a current by
     *     R14 + the Sensitivity pot: Iabc = (Vc5 - Vbe(Q2) - Vabc) / (R14 + Rsens).
     *   - The OTA's transconductance is proportional to Iabc, so OTA gain is LINEAR in
     *     Vc5 above a fixed offset (~1.3V). Gain is zero when C5 is nearly empty,
     *     and maximum when C5 has charged to 9V (fully released).
     *   - The Sensitivity pot sets Rsens, which scales Iabc, and therefore the maximum
     *     gain (Table 3 of the analysis: 5dB at 0.0 up to 32dB at 1.0, relative to the
     *     gain at the sustain point).
     *
     * Units: digital 1.0 is treated as 1 Volt.
     */
    class DynaCompDSP
    {
    public:
        DynaCompDSP() = default;

        void prepare(double sr) noexcept
        {
            sampleRate = static_cast<float>(sr);

            // Pre-OTA network, bilinear transform of the continuous transfer function:
            //   H(s) = (s*(s + w_z)) / (s^2 + s*w_p1 + w_p0^2)
            // Zero from R10 (16k) * C7 (10n): w_z = 1 / (16k * 10n) = 6250.0 rad/s (~995 Hz)
            constexpr double wz = 6251.7;
            constexpr double wp1 = 6351.3;
            constexpr double wp0sq = 6251700.0;

            const float K = 2.0f * sampleRate;
            const float K2 = K * K;

            const float num0 = K2 + (float)wz * K;
            const float num1 = -2.0f * K2;
            const float num2 = K2 - (float)wz * K;

            const float den0 = K2 + (float)wp1 * K + (float)wp0sq;
            const float den1 = -2.0f * K2 + 2.0f * (float)wp0sq;
            const float den2 = K2 - (float)wp1 * K + (float)wp0sq;

            const float invDen0 = 1.0f / den0;
            const float b0 = num0 * invDen0;
            const float b1 = num1 * invDen0;
            const float b2 = num2 * invDen0;
            const float a1 = den1 * invDen0;
            const float a2 = den2 * invDen0;

            preFilterL.setCoefficients(b0, b1, b2, a1, a2);
            preFilterR.setCoefficients(b0, b1, b2, a1, a2);

            // Magnitude of the pre-OTA network at the 1 kHz calibration frequency.
            {
                const std::complex<double> s(0.0, 2.0 * 3.14159265358979323846 * kCalibrationHz);
                preFilterGainAtCalibration = (float)std::abs((s * (s + wz)) / (s * s + s * wp1 + wp0sq));
            }

            // "Unity" gain: the overall gain (including the pre-OTA network) that takes the
            // calibration input to the sustained output level (kThreshold). See
            // setParameters(): the Sensitivity pot adds up to +32dB on top of this.
            unityGain = (kThreshold / kCalibrationInputPeak) / preFilterGainAtCalibration;

            // Post-OTA filter: 10 kHz 2nd-order Butterworth low-pass
            postFilterL.setCutoff(10000.0f, sampleRate);
            postFilterR.setCutoff(10000.0f, sampleRate);

            reset();
        }

        void reset() noexcept
        {
            capacitor = 1.0f; // C5 fully charged (fully released, maximum gain)
            envelope = 1.0f;
            gainReduction = 0.0f;

            preFilterL.reset();
            preFilterR.reset();
            postFilterL.reset();
            postFilterR.reset();
        }

        // releaseMs is the time constant of the C5 charge: R3 * C5. It is implemented by changing R3
        // (C5 is fixed at 10uF). The original circuit has R3 = 150k, i.e. releaseMs = kOriginalReleaseMs (1500).
        void setParameters(float sensitivity,
                           float releaseMs,
                           bool bypass) noexcept
        {
            // Maximum gain (C5 fully charged) by Sensitivity setting, relative to the
            // gain at the sustain point. (Table 3, MXR Dyna Comp analysis.)
            // Interpolated in dB, because the real pot is a C-taper.
            const float sensNorm = std::clamp(sensitivity, 0.0f, 1.0f);
            constexpr float sensDb[] = {5.0f, 10.0f, 20.0f, 25.0f, 32.0f}; // at 0, .25, .5, .75, 1.0
            const float pos = sensNorm * 4.0f;
            const int i = std::min((int)pos, 3);
            const float maxGainDb = sensDb[i] + (pos - (float)i) * (sensDb[i + 1] - sensDb[i]);
            // gain (linear) when Vc5 is at its 9V maximum.
            maxGainRatio = std::pow(10.0f, maxGainDb * 0.05f);
            maxGain = unityGain * maxGainRatio;

            // Release: C5 charges toward the 9V rail through R3, with time constant R3 * C5.
            const float r3 = std::clamp(releaseMs, 10.0f, 20000.0f) * 0.001f / kC5Farads;
            releaseRate = 1.0f - std::exp(-1.0f / (r3 * kC5Farads * sampleRate));

            // Attack: charge drained from C5 per sample, per volt of OTA output above the
            // threshold. Scaled so that the envelope engages in about kAttackSeconds from idle
            // at the calibration input. The drain is normalised by the maximum gain
            // (relative to the 20dB of the Sensitivity mid-point), since the analysis shows that
            // the attack takes about the same time (~9ms) at all Sensitivity settings.
            const float attSamples = std::max(kAttackSeconds * sampleRate, 1.0f);
            attackRate = (kMidSensitivityGain / maxGainRatio) / (attSamples * kThreshold);
            // The real circuit is continuous, but a discrete feedback loop with the post-OTA filter's
            // delay will overshoot and "hunt" if a single sample can drain most of the remaining Iabc.
            // Limit the net drop per sample to a fraction of the remaining control voltage (~0.4 ms time constant).
            maxDrainFraction = 1.0f - std::exp(-1.0f / (0.0004f * sampleRate));

            bypassed = bypass;
        }

        inline void processStereo(float inL, float inR, float &outputL, float &outputR) noexcept
        {
            if (bypassed)
            {
                gainReduction = 0.0f;
                outputL = inL; 
                outputR = inR;
                return;
            }

            // 1. Pre-OTA high-end emphasis filter network.
            const float boostedL = preFilterL.process(inL);
            const float boostedR = preFilterR.process(inR);

            // 2. Gain: Iabc is proportional to (Vc5 - offset), so the OTA gain is linear in
            // C5's voltage (not in dB). capacitor is Vc5 / 9V.
            const float iabc = std::max((capacitor - kIabcOffset) * kIabcScale, 0.0f);
            const float gain = maxGain * iabc;

            // 3. OTA. The output saturates at about +/-2V. (The OTA clips on output current;
            // in practice it only clips when the envelope has released and a transient arrives.)
            const float otaOutL = kOtaClip * std::tanh(boostedL * gain * (1.0f / kOtaClip));
            const float otaOutR = kOtaClip * std::tanh(boostedR * gain * (1.0f / kOtaClip));

            // 4. Post-OTA 10 kHz low-pass filter.
            const float wetL = postFilterL.process(otaOutL);
            const float wetR = postFilterR.process(otaOutR);

            // 5. Envelope generator, driven by the OTA OUTPUT (feedback topology).
            // C5 charges toward the rail (release), and Q4/Q5 drain it when the output exceeds
            // the threshold (attack). A single detector serves both channels, so we use the louder one.
            const float peak = std::max(std::abs(otaOutL), std::abs(otaOutR));
            const float excess = std::max(peak - kThreshold, 0.0f);
            const float delta = (1.0f - capacitor) * releaseRate - excess * attackRate;
            capacitor += std::max(delta, -maxDrainFraction * std::max(capacitor - kIabcOffset, 0.0f));

            envelope = capacitor;
            gainReduction = envelope; // for meter telemetry

            outputL = wetL;
            outputR = wetR;
        }

        // Returns 0 (fully released) to 1 (fully attacked). Not actually dB.
        float getGainReductionDb() const noexcept { return gainReduction; }

    private:
        // Sustained output level (peak, in Volts) at the OTA output at which Q4/Q5 begin to
        // conduct (0.7V at the detector inputs).
        static constexpr float kThreshold = 0.7f;
        // The analysis' reference input: -6dBV(pp) 1 kHz sine, 0.25 peak, which settles at
        // kThreshold with the envelope at its sustain point.
        static constexpr float kCalibrationInputPeak = 0.25f;
        static constexpr float kCalibrationHz = 1000.0f;
        // Iabc = (Vc5 - Vbe(Q2) - Vabc) / R. Vbe(Q2) ~ 0.6V; the Iabc pin of the OTA sits ~0.7V above ground.
        static constexpr float kIabcOffset = 1.3f / 9.0f;
        static constexpr float kIabcScale = 1.0f / (1.0f - kIabcOffset); // 1.0 when C5 is at 9V.
        static constexpr float kOtaClip = 2.0f;
        static constexpr float kMidSensitivityGain = 10.0f; // 20dB, the maximum gain at Sensitivity 0.5
        // Original circuit: R3 (150k) * C5 (10uF) = 1.5s.
        static constexpr float kC5Farads = 10e-6f;
        static constexpr float kOriginalReleaseMs = 150e3f * kC5Farads * 1000.0f;
        // Attack time of the original circuit (~9ms at all Sensitivity settings).
        static constexpr float kAttackSeconds = 0.009f;

        float sampleRate = 44100.0f;
        float unityGain = 1.0f;
        float preFilterGainAtCalibration = 1.0f;
        float maxGain = 1.0f;
        float maxGainRatio = 10.0f;
        float attackRate = 0.01f;
        float maxDrainFraction = 0.05f;
        float releaseRate = 0.0001f;
        bool bypassed = false;

        float capacitor = 1.0f; // Vc5 / 9V
        float envelope = 1.0f;
        float gainReduction = 0.0f;

        DirectBiquad preFilterL;
        DirectBiquad preFilterR;

        ButterworthLowpass postFilterL;
        ButterworthLowpass postFilterR;
    };
}
