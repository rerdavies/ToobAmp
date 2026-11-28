#pragma once

#pragma once
#include <cmath>
#include <algorithm>

class DynaCompDSP
{
public:
    DynaCompDSP() = default;

    void prepare(double sr) noexcept
    {
        sampleRate = static_cast<float>(sr);
        reset();
    }

    void reset() noexcept
    {
        envL = 0.0f;
        envR = 0.0f;
        gainReductionDb = 0.0f;
    }

    void setParameters(float outputDb, float sensitivityPercent, float attackMs, float releaseMs, float mixPercent, bool bypass) noexcept
    {
        outputGain = std::pow(10.0f, outputDb * 0.05f);
        const float sensNorm = std::clamp(sensitivityPercent * 0.01f, 0.0f, 1.0f);
        sensDrive = 0.35f + sensNorm * sensNorm * 18.0f;

        const float attTau = (std::clamp(attackMs, 0.5f, 100.0f) * 0.001f) * sampleRate;
        const float relTau = (std::clamp(releaseMs, 20.0f, 2000.0f) * 0.001f) * sampleRate;
        attCoeff = std::exp(-1.0f / std::max(attTau, 1.0f));
        relCoeff = std::exp(-1.0f / std::max(relTau, 1.0f));

        mix = std::clamp(mixPercent * 0.01f, 0.0f, 1.0f);
        bypassed = bypass;
    }

    void processStereo(float& sampleL, float& sampleR) noexcept
    {
        if (bypassed)
        {
            gainReductionDb = 0.0f;
            return;
        }

        const float dryL = sampleL;
        const float dryR = sampleR;

        // Peak detector
        const float inAbsL = std::abs(dryL) * sensDrive;
        const float inAbsR = std::abs(dryR) * sensDrive;

        if (inAbsL > envL)
            envL = inAbsL + attCoeff * (envL - inAbsL);
        else
            envL = inAbsL + relCoeff * (envL - inAbsL);

        if (inAbsR > envR)
            envR = inAbsR + attCoeff * (envR - inAbsR);
        else
            envR = inAbsR + relCoeff * (envR - inAbsR);

        // CA3080 OTA transconductance gain cell
        const float squashL = 1.0f / (1.0f + 3.8f * envL);
        const float squashR = 1.0f / (1.0f + 3.8f * envR);

        const float minSquash = std::min(squashL, squashR);
        gainReductionDb = std::clamp(20.0f * std::log10(std::max(minSquash, 0.015f)), -36.0f, 0.0f);

        // Differential saturation stage
        const float satInL = dryL * squashL * outputGain;
        const float satInR = dryR * squashR * outputGain;

        const float wetL = std::tanh(satInL * 1.15f) * 0.95f;
        const float wetR = std::tanh(satInR * 1.15f) * 0.95f;

        sampleL = std::clamp(dryL * (1.0f - mix) + wetL * mix, -1.0f, 1.0f);
        sampleR = std::clamp(dryR * (1.0f - mix) + wetR * mix, -1.0f, 1.0f);
    }

    float getGainReductionDb() const noexcept { return gainReductionDb; }

private:
    float sampleRate = 44100.0f;
    float outputGain = 1.0f;
    float sensDrive = 1.0f;
    float attCoeff = 0.995f;
    float relCoeff = 0.995f;
    float mix = 1.0f;
    bool bypassed = false;

    float envL = 0.0f;
    float envR = 0.0f;
    float gainReductionDb = 0.0f;
};