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
#include <limits>
#include "LsNumerics/LsMath.hpp"

namespace toob {
    class SoftClip {
    public:
        SoftClip();
        void Initialize();
        void SetClipLevelDb(float value);

        float Tick(float input) {
            return postMul * std::tanh(input * preMul);
        }

    private: 
        float clipLevelDb = 6;
        float preMul = 1.0;
        float postMul = 1.0;

    };

    //// 
    inline SoftClip::SoftClip() 
    {
        auto t = this->clipLevelDb;
        this->clipLevelDb = std::numeric_limits<float>::max();
        SetClipLevelDb(t);

    }
    inline void SoftClip::Initialize() 
    {
    }

    inline void SoftClip::SetClipLevelDb(float value)
    {
        if (value != this->clipLevelDb)
        {
            this->clipLevelDb = value;
            preMul = LsNumerics::Db2Af(value);
            postMul = 1.0f/std::tanh(1.0f*preMul); // 0dBFS in -> 0dBFS out.
        }
    }
};