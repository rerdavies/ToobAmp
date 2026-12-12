/*
 *   Copyright (c) 2022 Robin E. R. Davies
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
#include "ChebyshevDownsamplingFilter.h"
#include <cmath>
#include <exception>

using namespace toob;

static double a2db(double amplitude)
{
    return std::log10(amplitude) * 20;
}

void ChebyshevDownsamplingFilter::Design(double samplingFrequency,
                                         double dbRipple, double cutoffFrequency,
                                         double bandstopDb, double bandstopFrequency)
{
    for (int order = 2; order < 20; ++order)
    {
        filter.setup(order, samplingFrequency, cutoffFrequency, dbRipple);
        Iir::complex_t response = filter.response(bandstopFrequency / samplingFrequency);

        double db = a2db(std::abs(response));
        if (db < bandstopDb)
            return;
    }
    throw std::invalid_argument("Downsampling filter design failed.");
}

void UpSampler::Initialize(double sampleRate, int N)
{
    double upsampledRate = sampleRate * N;
    double downsamplingCutoff = 20000;
    this->dxScale = 1.0f / N;
    if (sampleRate < 48000)
    {
        downsamplingCutoff = 20000 * sampleRate / 48000;
    }
    double downsamplingBandStop = (sampleRate - downsamplingCutoff);
    const double BANDSTOP_DB = -80;

    upsamplingFilter.Design(upsampledRate, 0.5, downsamplingCutoff, BANDSTOP_DB, downsamplingBandStop);
}
void UpSampler::TickInput(float value)
{
    this->dx = (value - lastSample) * this->dxScale;
}
float UpSampler::TickOutput()
{
    lastSample += dx;
    return upsamplingFilter.Tick(lastSample);
}

void DownSampler::Initialize(double baseSampleRate, int N)
{
    double upsampledRate = baseSampleRate * N;
    double downsamplingCutoff = 20000;
    if (baseSampleRate < 48000)
    {
        downsamplingCutoff = 20000 * baseSampleRate / 48000;
    }
    double downsamplingBandStop = (baseSampleRate - downsamplingCutoff);
    const double BANDSTOP_DB = -80;

    downsamplingFilter.Design(upsampledRate, 0.5, downsamplingCutoff, BANDSTOP_DB, downsamplingBandStop);
}

void DownSampler::TickInput(float value)
{
    this->lastSample = this->downsamplingFilter.Tick(value);
}
float DownSampler::TickOutput()
{
    // just decimate (the anti-aliasing filter was applied in TickInput)
    return lastSample;
}
