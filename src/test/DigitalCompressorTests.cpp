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
#include "../AudioData.hpp"
#include "Table.hpp"

#include <iostream>
#include "../DigitalCompressorDSP.hpp"
#include <limits>
#include <numbers>
#include <functional>
#include <fstream>

using namespace dcomp;
using namespace toob;
using namespace LsNumerics;

static constexpr float DEFAULT_SAMPLE_RATE = 48000.0f * 4;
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

TEST_CASE("DigitalCompressor", "[DigitalCompressor]")
{

    constexpr bool PRINT_DEBUG_INFO = false;
    
    using CompressorParameters = DigitalCompressorDSP::CompressorParameters;

    auto run = [](float dbvPP, float f, CompressorParameters params, float seconds, std::vector<float> &output,
                  std::vector<float> &gainDb)
    {
        DigitalCompressorDSP compressor;
        compressor.initialize(DEFAULT_SAMPLE_RATE);
        compressor.setParameters(
            params.thresholdDb,
            params.ratio,
            params.attackMs,
            params.releaseMs,
            false,
            6.0f,
            params.outputVolumeDb);

        std::vector<float> input = MakeSinWave(DEFAULT_SAMPLE_RATE, seconds, f, Db2Af(dbvPP));
        size_t samplecount = input.size();
        output.resize(input.size() * 2);
        gainDb.resize(input.size() * 2);
        for (size_t i = 0; i < samplecount; ++i)
        {
            output[i] = compressor.process(input[i]);
            gainDb[i] = compressor.getGainReductionDb();
        }
        for (size_t i = samplecount; i < samplecount * 2; ++i)
        {
            output[i] = compressor.process(0.0f);
            gainDb[i] = compressor.getGainReductionDb();
        }
    };

    auto writeWaveFile = [](const std::vector<float> &output, const std::vector<float> &gainReduction)
    {
        WavWriter writer;
        writer.Open("/tmp/WavOutputTest.wav");
        AudioData data{(size_t)DEFAULT_SAMPLE_RATE, 2, output.size()};
        if (output.size() != gainReduction.size())
        {
            throw std::runtime_error("Invalid arguments");
        }
        auto &dataChannel = data.getChannel(0);
        for (size_t i = 0; i < output.size(); ++i)
        {
            dataChannel[i] = std::clamp(output[i] * 0.5f, -1.0f, 1.0f);
        }
        auto &gainChannel = data.getChannel(1);
        for (size_t i = 0; i < gainReduction.size(); ++i)
        {
            float value = gainReduction[i];
            value = std::clamp(value, -32.0f, 32.0f);
            value *= (1.0f / 32.0f);
            gainChannel[i] = value;
        }

        writer.Write(data, false);
    };

    SECTION("Soft Clip")
    {
        SoftClip softClip;

        softClip.Initialize();
        for (float limit = 12.0; limit >= -12.1; limit -= 6)
        {
            softClip.SetClipLevelDb(limit);


            float y0 = softClip.Tick(1.0f);
            CHECK(std::abs(y0-1.0f) < 1E-6);

            float yLarge = softClip.Tick(2.0);
            CHECK(yLarge <= Db2Af(-limit));


        }

    }

    SECTION("Compressor")
    {

        std::vector<float> output;
        std::vector<float> gain;

        // Sustained output level is regulated over a wide range of input levels.
        float lastPeak = 0;

        CompressorParameters basicParams = {
            .thresholdDb = -30,
            .ratio = 6,
            .attackMs = 2,
            .releaseMs = 240,
            .enableSoftClipping = false,
            .outputVolumeDb = 0,
        };

        toob::Table table;
        for (float dBFS = 0; dBFS >= -50.01; dBFS -= 2)
        {
            run(dBFS, 1000, basicParams, 0.6f, output, gain);
            float sustainedPeak = VectorMax(output, output.size() * 1 / 4, output.size() / 2);

            float sustainedPeakDb = Af2Db(sustainedPeak);

            writeWaveFile(output, gain);

            float slope = 1.0f - 1.0f / basicParams.ratio;
            float normalizingGainDb = std::max(-basicParams.thresholdDb, 0.0f) * slope;
            float expectedPeak = dBFS + normalizingGainDb + basicParams.outputVolumeDb - std::max(dBFS - basicParams.thresholdDb, 0.0f) * slope;

            table.Add("dB In", dBFS);
            table.Add("dB Out", sustainedPeakDb);
            table.Add("expected", expectedPeak);
            table.Add("e", sustainedPeakDb - expectedPeak);
            table.NextRow();

            if (dBFS > basicParams.thresholdDb + 6)
            {
                CHECK(std::abs(sustainedPeakDb - expectedPeak) < 1.0);
            }
            else if (dBFS < basicParams.thresholdDb + 6)
            {
                CHECK(std::abs(sustainedPeakDb - expectedPeak) < 1.0);
            }
            else
            {
                // we have a soft knee, not sure how to characterize it.
                // but it looks great, by inspection.
            }

            // REQUIRE(peak < 0.8);
            // if (lastPeak != 0)
            // {
            //     REQUIRE(Af2Db(peak / lastPeak) < 2.0);
            // }
            lastPeak = sustainedPeak;
        }
        if (PRINT_DEBUG_INFO)
        {
            table.Print(std::cout);
        }

    }
}
