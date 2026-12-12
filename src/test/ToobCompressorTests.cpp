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

#include "catch_include.hpp"
#include "../LsNumerics/LsMath.hpp"
#include "../WavWriter.hpp"

#include <iostream>
#include "../DynaCompDSP.hpp"
#include <limits>
#include <numbers>
#include <functional>
#include <fstream>

using namespace dcomp;
using namespace toob;
using namespace LsNumerics;

static constexpr float DEFAULT_SAMPLE_RATE = 48000.0f*4;
static std::vector<float> MakeSinWave(float sampleRate, float seconds, float f, float mag)
{
    std::vector<float> result;
    result.resize((size_t)(sampleRate * seconds));

    float x = 0;
    float dx = f / sampleRate * 2 * std::numbers::pi;

    for (size_t i = 0; i < result.size(); ++i)
    {
        result[i] = std::sin(x) * mag;
        x += dx;
    }
    return result;
}

static float VectorMin(const std::vector<float> &values, size_t start, size_t end)
{
    float minValue = std::numeric_limits<float>::max();
    for (size_t i = start; i < end; ++i)
    {
        float v = values[i];
        if (v < minValue)
        {
            minValue = v;
        }
    }
    return minValue;
}
static float VectorMax(const std::vector<float> &values, size_t start, size_t end)
{
    float maxValue = -std::numeric_limits<float>::max();
    for (size_t i = start; i < end; ++i)
    {
        float v = values[i];
        if (v > maxValue)
        {
            maxValue = v;
        }
    }
    return maxValue;
}

static inline bool float_equal(float v1, float v2, float tolerance)
{
    return std::abs(v2 - v1) <= tolerance;
}


TEST_CASE("OtaCompressor", "[OtaCompressor]")
{
    SECTION("Compressor")
    {
        auto run = [](float dbvPP, float f, float sensitivity, float seconds, std::vector<float> &output)
        {
            DynaCompDSP compressor;
            compressor.initialize(DEFAULT_SAMPLE_RATE);
            compressor.setParameters(sensitivity,1500,false);
            std::vector<float> input = MakeSinWave(DEFAULT_SAMPLE_RATE, seconds, f, 0.5f * Db2Af(dbvPP));
            output.resize(input.size());
            for (size_t i = 0; i < input.size(); ++i)
            {
                output[i] = compressor.process(input[i]);
            }
        };

        auto writeWaveFile = [](const std::vector<float> &output) {
            WavWriter writer;
            writer.Open("/tmp/WavOutputTest.wav");
            writer.Write(DEFAULT_SAMPLE_RATE, output,true);
        };
        std::vector<float> output;

        // Sustained output level is regulated over a wide range of input levels.
        float lastPeak = 0;
        for (float dbvPP : {-36.0f, -24.0f, -12.0f})
        {
            run(dbvPP, 480, 1.0, 0.5, output);
            float peak = VectorMax(output, output.size() * 9 / 10, output.size());
            REQUIRE(peak > 0.70);
            REQUIRE(peak < 0.8);
            if (lastPeak != 0)
            {
                REQUIRE(Af2Db(peak / lastPeak) < 2.0);
            }
            lastPeak = peak;
            writeWaveFile(output);
        }

        // Onset of a loud signal overdrives the OTA, and then settles.
        run(-12, 480, 1.0, 0.5, output);
        size_t t10ms = (size_t)(DEFAULT_SAMPLE_RATE * 0.01);
        float onsetPeak = VectorMax(output, 0, t10ms);
        float settledPeak = VectorMax(output, output.size() * 9 / 10, output.size());

        writeWaveFile(output);

        REQUIRE(onsetPeak > 1.0);
        REQUIRE(onsetPeak < 2.5);
        REQUIRE(settledPeak < 0.8);

        // Lower sensitivity produces less onset overdrive.
        run(-12, 480, 0.0, 0.5, output);

        REQUIRE(VectorMax(output, 0, t10ms) < onsetPeak * 0.8);

        // Output is bounded and free of NaNs on extreme input.
        run(20, 1000, 1.0, 0.2, output);
        for (float v : output)
        {
            REQUIRE(std::isfinite(v));
            REQUIRE(std::abs(v) < 3.0);
        }
        writeWaveFile(output);
    }
}
