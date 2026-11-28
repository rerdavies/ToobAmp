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

#include "ToobCompressor.hpp"
#include "LsNumerics/Denorms.hpp"

ToobCompressor::ToobCompressor(double rate,
                               const char *bundle_path,
                               const LV2_Feature *const *features)
    : ToobCompressorBase(rate, bundle_path, features)
{
    compressor.prepare(rate);
    trimDezipper.SetSampleRate(rate);
    trimDezipper.SetRate(0.1);
    outputDezipper.SetSampleRate(rate);
    outputDezipper.SetRate(0.1);
    compressorEnvelope.SetSampleRate(rate);

    const int32_t INPUT_UPDATES_PER_SEC = 15;
    vuMaxSampleCount = uint32_t(rate / INPUT_UPDATES_PER_SEC);
    trimOut.SetSampleRate(rate);
    dryWetDezipper.SetSampleRate(rate);
}

ToobCompressor::~ToobCompressor()
{
}

void ToobCompressor::Activate()
{
    compressor.reset();
    trimDezipper.Reset(this->trim.GetDb());
    outputDezipper.Reset(this->output.GetDb());
    trimOut.Reset();
    compressorEnvelope.Reset(0);

    UpdateCompressorControls();
}
void ToobCompressor::Deactivate()
{
}

void ToobCompressor::UpdateCompressorControls()
{
    compressor.setParameters(
        this->sensitivity.GetValue(), // sensitivity [0..1]
        this->release.GetValue(),     // release time ms.
        false);
}
void ToobCompressor::UpdateControls()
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
        constexpr float OUTPUT_TRIM = -6.0;
        outputDezipper.SetTarget(output.GetDb()+OUTPUT_TRIM);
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
void ToobCompressor::CaptureVu(float value)
{
    value = std::abs(value) * gInputVuAdjustment;
    trimOut.AddValue(value);
}

void ToobCompressor::CaptureVu(float valueL, float valueR)
{
    double value = std::max(std::abs(valueL), std::abs(valueR)) * gInputVuAdjustment;
    trimOut.AddValue(value);
}

void ToobCompressor::Compressor(uint32_t n_samples)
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
    for (size_t i = 0; i < n_samples; ++i)
    {
        auto trim = this->trimDezipper.Tick();

        float output = this->outputDezipper.Tick();
        float dryWet = this->dryWetDezipper.Tick();

        float inLValue = inL[i] ;
        float inRValue = inR[i] ;
        float resultLeft = inLValue*trim, resultRight = inRValue*trim;
        CaptureVu(resultLeft, resultRight);
        compressor.processStereo(resultLeft, resultRight);
        resultLeft *= output;
        resultRight *= output;
        resultLeft = (1.0f-dryWet)*inLValue + resultLeft*dryWet;
        resultRight = (1.0-dryWet)*inRValue + resultRight*dryWet;

        outL[i] = resultLeft;
        if (outR)
        {
            outR[i] = resultRight;
            outR[i] = inLValue;
        }
    }
}

void ToobCompressor::Run(uint32_t n_samples)
{
    fp_state_t fp_state = LsNumerics::disable_denorms();

    UpdateControls();
    Compressor(n_samples);
    compressorEnvelope.SetValue(1.0f - compressor.getGainReductionDb());
    LsNumerics::restore_denorms(fp_state);
}

REGISTRATION_DECLARATION PluginRegistration<ToobCompressor> toobCompressorRegistration(ToobCompressor::URI);
