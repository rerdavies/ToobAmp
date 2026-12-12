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

#pragma once
#include "../iir/ChebyshevI.h"
namespace toob {

    class ChebyshevDownsamplingFilter {
    private:
        Iir::ChebyshevI::LowPass<20> filter;
    public:
        /// Design the Chebyshev filter of minimum order than can attenuate bandstopDb at bandstopFrequency
        void Design(double samplingFrequency, 
            double dbRipple, double cutoffFrequency,
            double bandstopDb, double bandstopFrequency);

        void Reset()
        {
            filter.reset();
        }
        double Tick(double input)
        {
            return filter.filter(input);
        }
    };

    class UpSampler {
    public: 
        void Initialize(double sampleRate, int N);

        void Reset();

        void TickInput(float value);  // Call at the base rate.
        float TickOutput(); // Call at the upsampled rate.

    private: 
        ChebyshevDownsamplingFilter upsamplingFilter;
        
        float lastSample = 0.0f;
        float dx = 0.0f;
        float dxScale = 0.25;

    };
    class DownSampler {
    public: 
        void Initialize(double baseSampleRate, int N);
        
        void Reset();

        void TickInput(float value);  // Call N times at the upsampled rate.
        float TickOutput(); // Call 1 time at the downsampled rate.

    private: 
        ChebyshevDownsamplingFilter downsamplingFilter;
        
        float lastSample = 0.0f;

    };



}