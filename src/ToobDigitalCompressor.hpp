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

#pragma once

#define DEFINE_LV2_PLUGIN_BASE

#include <chrono>
#include <filesystem>
#include <memory>
#include "ToobOtaCompressorInfo.hpp"
#include "DbDezipper.h"
#include "ControlDezipper.h"
#include "DcompDSP.hpp"
#include "Filters/ChebyshevDownsamplingFilter.h"

using namespace lv2c::lv2_plugin;
using namespace compressor_plugin;
using namespace toob;

#define OTA_UPSAMPLING 1

// help intellisense disambiguate between conflicting declarations.
#include "InputPort.h"
namespace compressor_plugin
{
    using RangedDbInputPort = toob::RangedDbInputPort;
    using RangedInputPort = toob::RangedInputPort;
};

class ToobOtaCompressor : public compressor_plugin::ToobOtaCompressorBase
{
public:
    using super = compressor_plugin::ToobOtaCompressorBase;

    static Lv2Plugin *Create(double rate,
                             const char *bundle_path,
                             const LV2_Feature *const *features)
    {
        return new ToobOtaCompressor(rate, bundle_path, features);
    }
    ToobOtaCompressor(double rate,
                   const char *bundle_path,
                   const LV2_Feature *const *features);

    virtual ~ToobOtaCompressor();

    static constexpr const char *URI = "http://two-play.com/plugins/toob-compressor";

protected:
    virtual void Compressor(uint32_t n_samples);

    virtual void Run(uint32_t n_samples) override;

    virtual void Activate() override;
    virtual void Deactivate() override;

private:
    static constexpr float OUTPUT_TRIM = -11.0;

    void UpdateCompressorControls();
    void CaptureVu(float valueL, float valueR);
    void CaptureVu(float value);
    float vuValue = 0;
    uint32_t vuSampleCount = 0;
    uint32_t vuMaxSampleCount = 1;

    void UpdateControls();
    DbDezipper trimDezipper;
    DbDezipper outputDezipper;
    ControlDezipper dryWetDezipper;

#if OTA_UPSAMPLING
    float lastValueL = 0;
    float lastValueR = 0;

    ChebyshevDownsamplingFilter upsamplingFilterL;
    ChebyshevDownsamplingFilter upsamplingFilterR;
    ChebyshevDownsamplingFilter downsamplingFilterL;
    ChebyshevDownsamplingFilter downsamplingFilterR;
#endif

    dcomp::DynaCompDSP compressor;
};
