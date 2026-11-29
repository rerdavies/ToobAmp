// Copyright (c) Robin E. R. Davies
//
// Permission is hereby granted, free of charge, to any person obtaining a copy of
// this software and associated documentation files (the "Software"), to deal in
// the Software without restriction, including without limitation the rights to
// use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of
// the Software, and to permit persons to whom the Software is furnished to do so,
// subject to the following conditions:
//
// The above copyright notice and this permission notice shall be included in all
// copies or substantial portions of the Software.
//
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
// IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS
// FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
// COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER
// IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN
// CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

#include "ToobOtaCompressor.hpp"
#include "LsNumerics/Denorms.hpp"

ToobOtaCompressor::ToobOtaCompressor(double rate,
                               const char *bundle_path,
                               const LV2_Feature *const *features)
    : ToobOtaCompressorBase(rate, bundle_path, features)
{
#if OTA_UPSAMPLING
    double upsampledRate = rate * 4;
    compressor.prepare(upsampledRate);
#else
    compressor.prepare(rate);
#endif
    trimDezipper.SetSampleRate(rate);
    trimDezipper.SetRate(0.1);
    outputDezipper.SetSampleRate(rate);
    outputDezipper.SetRate(0.1);
    compressorEnvelope.SetSampleRate(rate);

    const int32_t INPUT_UPDATES_PER_SEC = 15;
    vuMaxSampleCount = uint32_t(rate / INPUT_UPDATES_PER_SEC);
    trimOut.SetSampleRate(rate);
    dryWetDezipper.SetSampleRate(rate);

#if OTA_UPSAMPLING
    double downsamplingCutoff = 20000;
    if (rate < 48000)
    {
        downsamplingCutoff = rate * 20000 / 48000;
    }
    double downsamplingBandStop = (rate - downsamplingCutoff);
    const double BANDSTOP_DB = -80;
#endif

#if OTA_UPSAMPLING
    upsamplingFilterL.Design(upsampledRate, 0.5, downsamplingCutoff, BANDSTOP_DB, downsamplingBandStop);
    upsamplingFilterR.Design(upsampledRate, 0.5, downsamplingCutoff, BANDSTOP_DB, downsamplingBandStop);
    downsamplingFilterL.Design(upsampledRate, 0.5, downsamplingCutoff, BANDSTOP_DB, downsamplingBandStop);
    downsamplingFilterR.Design(upsampledRate, 0.5, downsamplingCutoff, BANDSTOP_DB, downsamplingBandStop);
#endif
}

ToobOtaCompressor::~ToobOtaCompressor()
{
}

void ToobOtaCompressor::Activate()
{
    compressor.reset();
    trimDezipper.Reset(this->trim.GetDb());
    outputDezipper.Reset(this->output.GetDb()+OUTPUT_TRIM);
    trimOut.Reset();
    compressorEnvelope.Reset(0);

    UpdateCompressorControls();
#if OTA_UPSAMPLING
    lastValueL = 0.0f;
    lastValueR = 0.0f;
#endif
}
void ToobOtaCompressor::Deactivate()
{
}

void ToobOtaCompressor::UpdateCompressorControls()
{
    compressor.setParameters(
        this->sensitivity.GetValue(), // sensitivity [0..1]
        this->release.GetValue(),     // release time ms.
        false);
}
void ToobOtaCompressor::UpdateControls()
{
    if (trim.HasChanged())
    {
        trimDezipper.SetTarget(trim.GetDb());
    }
    if (output.HasChanged())
    {
        // Reduce output gain a bit because the Envelope tends to
        // overshoot on attacks. This value keeps dBU levels constant from
        // input to output. Experimentally derived.
        outputDezipper.SetTarget(output.GetDb() + OUTPUT_TRIM);
    }
    if (this->sensitivity.HasChanged() || release.HasChanged())
    {
        UpdateCompressorControls();
    }

    if (dryWet.HasChanged())
    {
        dryWetDezipper.To(dryWet.GetValue(), 0.1);
    }
}

static float gInputVuAdjustment = Db2AF(6.0f, -96.0f);
void ToobOtaCompressor::CaptureVu(float value)
{
    value = std::abs(value) * gInputVuAdjustment;
    trimOut.AddValue(value);
}

void ToobOtaCompressor::CaptureVu(float valueL, float valueR)
{
    double value = std::max(std::abs(valueL), std::abs(valueR)) * gInputVuAdjustment;
    trimOut.AddValue(value);
}

void ToobOtaCompressor::Compressor(uint32_t n_samples)
{
    const float *inL = this->inL.Get();
    const float *inR = this->inR.Get();
    if (inR == nullptr)
    {
        inR = inL;
    }

    // stereo.
    float *outL = this->outL.Get();
    float *outR = this->outR.Get();

#if OTA_UPSAMPLING
    float lastValueL = this->lastValueL;
    float lastValueR = this->lastValueR;
#endif

    for (size_t i = 0; i < n_samples; ++i)
    {
        auto trim = this->trimDezipper.Tick();

        float output = this->outputDezipper.Tick();
        float dryWet = this->dryWetDezipper.Tick();

        float inLValue = inL[i];
        float inRValue = inR[i];
        float trimmedInL = inLValue * trim, trimmedInR = inRValue * trim;
        CaptureVu(trimmedInL, trimmedInR);

        // To upsample, linear interpolate supersampled values, and smooth with the upsamplingFilter.
        float resultL, resultR;

#if OTA_UPSAMPLING
        float dxL = (trimmedInL - lastValueL) * 0.25;
        float dxR = (trimmedInR - lastValueR) * 0.256;

        float compressorOutL, compressorOutR;

        float superLeft = lastValueL;
        float superRight = lastValueR;

        for (int i = 0; i < 4; ++i)
        {
            const float compressorInL = upsamplingFilterL.Tick(superLeft);
            const float compressorInR = upsamplingFilterR.Tick(superRight);

            compressor.processStereo(compressorInL, compressorInR, compressorOutL, compressorOutR);

            // To downsample, lowpass to downsampled nyquist rate, and decimate.
            resultL = downsamplingFilterL.Tick(compressorOutL);
            resultR = downsamplingFilterR.Tick(compressorOutR);

            superLeft += dxL;
            superRight += dxR;
        }
        lastValueL = trimmedInL;
        lastValueR = trimmedInR;
#else
        compressor.processStereo(trimmedInL, trimmedInR, resultL, resultR);
#endif
        resultL *= output;
        resultR *= output;
        resultL = (1.0f - dryWet) * inLValue + resultL * dryWet;
        resultR = (1.0 - dryWet) * inRValue + resultR * dryWet;

        outL[i] = resultL;
        if (outR)
        {
            outR[i] = resultR;
            // outR[i] = inLValue; // yyy: DELETE ME! Debug artifact!
        }
    }
#if OTA_UPSAMPLING
    this->lastValueL = lastValueL;
    this->lastValueR = lastValueR;
#endif
}

void ToobOtaCompressor::Run(uint32_t n_samples)
{
    fp_state_t fp_state = LsNumerics::disable_denorms();

    UpdateControls();
    Compressor(n_samples);
    compressorEnvelope.SetValue(1.0f - compressor.getGainReductionDb());
    LsNumerics::restore_denorms(fp_state);
}

REGISTRATION_DECLARATION PluginRegistration<ToobOtaCompressor> toobCompressorRegistration(ToobOtaCompressor::URI);
