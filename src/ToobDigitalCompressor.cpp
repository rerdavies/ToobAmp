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

#include "ToobDigitalCompressor.hpp"
#include "LsNumerics/Denorms.hpp"

ToobDigitalCompressor::ToobDigitalCompressor(double rate,
                                             const char *bundle_path,
                                             const LV2_Feature *const *features)
    : ToobDigitalCompressorBase(rate, bundle_path, features)
{
#if DIGITAL_COMPRESSOR_UPSAMPLING
    double upsampledRate = rate * 4;
    compressor.initialize(upsampledRate);
#else
    compressor.prepare(rate);
#endif
    outputDezipper.SetSampleRate(rate);
    outputDezipper.SetRate(0.1);
    trimDezipper.SetSampleRate(rate);
    trimDezipper.SetRate(0.1);
    compressorEnvelope.SetSampleRate(rate);

    dryWetDezipper.SetSampleRate(rate);

#if DIGITAL_COMPRESSOR_UPSAMPLING
    double downsamplingCutoff = 20000;
    if (rate < 48000)
    {
        downsamplingCutoff = rate * 20000 / 48000;
    }
    double downsamplingBandStop = (rate - downsamplingCutoff);
    const double BANDSTOP_DB = -80;
#endif

#if DIGITAL_COMPRESSOR_UPSAMPLING
    upsamplingFilterL.Design(upsampledRate, 0.5, downsamplingCutoff, BANDSTOP_DB, downsamplingBandStop);
    upsamplingFilterR.Design(upsampledRate, 0.5, downsamplingCutoff, BANDSTOP_DB, downsamplingBandStop);
    downsamplingFilterL.Design(upsampledRate, 0.5, downsamplingCutoff, BANDSTOP_DB, downsamplingBandStop);
    downsamplingFilterR.Design(upsampledRate, 0.5, downsamplingCutoff, BANDSTOP_DB, downsamplingBandStop);
#endif
}

ToobDigitalCompressor::~ToobDigitalCompressor()
{
}

void ToobDigitalCompressor::Activate()
{
    compressor.reset();
    trimDezipper.Reset(this->trim.GetDb());
    outputDezipper.Reset(this->volume.GetDb() + OUTPUT_TRIM);
    dryWetDezipper.To(this->dryWet.GetValue(), 0);
    compressorEnvelope.Reset(0);

    UpdateCompressorControls();
#if DIGITAL_COMPRESSOR_UPSAMPLING
    lastValueL = 0.0f;
    lastValueR = 0.0f;
#endif
}
void ToobDigitalCompressor::Deactivate()
{
}

void ToobDigitalCompressor::UpdateCompressorControls()
{
    compressor.setParameters(
        this->threshold.GetDb(),
        this->ratio.GetValue(),
        this->attack.GetValue(),
        this->release.GetValue(),
        this->softClip.GetValue() != 0,
        -12 + 15*this->softClip.GetValue(),
        0);
}
void ToobDigitalCompressor::UpdateControls()
{
    if (trim.HasChanged())
    {
        trimDezipper.SetTarget(trim.GetDb());
    }
    if (volume.HasChanged())
    {
        // Reduce output gain a bit because the Envelope tends to
        // overshoot on attacks. This value keeps dBU levels constant from
        // input to output. Experimentally derived.
        outputDezipper.SetTarget(volume.GetDb() + OUTPUT_TRIM);
    }

    if (dryWet.HasChanged())
    {
        dryWetDezipper.To(dryWet.GetValue(), 0.1);
    }
    if (threshold.HasChanged() || ratio.HasChanged() || trim.HasChanged() || attack.HasChanged() ||
        release.HasChanged() ||
        softClip.HasChanged())
    {
        UpdateCompressorControls();
    }
}

void ToobDigitalCompressor::Compressor(uint32_t n_samples)
{
    const float *inL = this->inL.Get();
    float *outL = this->outL.Get();
 
#if DIGITAL_COMPRESSOR_UPSAMPLING
    float lastValueL = this->lastValueL;
#endif

    for (size_t i = 0; i < n_samples; ++i)
    {
        float output = this->outputDezipper.Tick();
        float dryWet = this->dryWetDezipper.Tick();
        float trim = this->trimDezipper.Tick();

        float inLValue = inL[i];
        float trimmedInL = inLValue * trim;

        float resultL;

#if DIGITAL_COMPRESSOR_UPSAMPLING
        // To upsample, linear interpolate supersampled values, and smooth with the upsamplingFilter.
        float dxL = (trimmedInL - lastValueL) * 0.25;

        float compressorOutL;

        float superLeft = lastValueL;

        for (int i = 0; i < 4; ++i)
        {
            const float compressorInL = upsamplingFilterL.Tick(superLeft);

            compressorOutL = compressor.process(compressorInL);

            // To downsample, lowpass to downsampled nyquist-ish frequency, and decimate.
            resultL = downsamplingFilterL.Tick(compressorOutL);

            superLeft += dxL;
        }
        lastValueL = trimmedInL;
#else
        resultL = compressor.process(trimmedInL);
#endif
        resultL *= output;
        resultL = (1.0f - dryWet) * inLValue + resultL * dryWet;

        outL[i] = resultL;
    }
#if DIGITAL_COMPRESSOR_UPSAMPLING
    this->lastValueL = lastValueL;
    this->lastValueR = lastValueR;
#endif
}

void ToobDigitalCompressor::Run(uint32_t n_samples)
{
    fp_state_t fp_state = LsNumerics::disable_denorms();

    UpdateControls();
    Compressor(n_samples);
    compressorEnvelope.SetValue(std::clamp(compressor.getGainReductionDb() / 32.0f, 0.0f, 1.0f));
    LsNumerics::restore_denorms(fp_state);
}

REGISTRATION_DECLARATION PluginRegistration<ToobDigitalCompressor> toobDigitalCompressorRegistration(ToobDigitalCompressor::URI);
