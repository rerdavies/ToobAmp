# CMakeList.txt : CMake project for ToobAmp, include source and define
# project specific logic here.
#
cmake_minimum_required(VERSION 3.18)

set(LV2C_INCLUDE_DIRS
    ${PROJECT_SOURCE_DIR}/modules/lv2cairo/src/lv2c/include
    ${PROJECT_SOURCE_DIR}/modules/lv2cairo/src/lv2c_ui/include
    ${PROJECT_SOURCE_DIR}/modules/lv2cairo/src/lv2_plugin/include
)

include_directories(${PROJECT_SOURCE_DIR}/modules)


find_package(PkgConfig REQUIRED)

find_package(Catch2 QUIET)
set(TOOB_CATCH_VERSION3 FALSE)
if(Catch2_VERSION VERSION_GREATER "3.0.0")
    set(TOOB_CATCH_VERSION3 TRUE)
endif()
add_definitions(-DTOOB_USE_CATCH3)

message(STATUS "Catch2 version: ${Catch2_VERSION} ${TOOB_CATCH_VERSION3}")

set(CMAKE_MODULE_PATH ${PROJECT_BINARY_DIR}/modules/lv2cairo)
#find_package(Lv2c REQUIRED)

include("${PROJECT_SOURCE_DIR}/CMakeUtil/OsVersion.cmake")

# Ubuuntu 21.04 boost static libraries don't have -fPIC, so linking fails.
if("${OSV_LINUX_DISTRO} ${OSV_LINUX_VERSION} ${CMAKE_DEB_HOST_ARCH}"
    STREQUAL "Ubuntu 21.04 arm64")
    message(STATUS "Disabling use of Boost static libraries on Ubuntu 21.04")
    set(Boost_USE_STATIC_LIBS OFF)
else()
    set(Boost_USE_STATIC_LIBS ON)
endif()

if(CMAKE_VERSION VERSION_GREATER 3.30)
    find_package(Boost CONFIG REQUIRED COMPONENTS iostreams) # See CMake policy CMP0167
else()
    find_package(Boost REQUIRED COMPONENTS iostreams)
endif()

find_package(Catch2 REQUIRED)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

if(DEFINED BUILD_MACHINE)
    message(STATUS "Google Profiler support disabled.}")
    set(PROFILER 0) #no google-perf install on build machine.
else()
    # set(PROFILER 1)  # enables google profiler in ConvolutionReverbTest, ProfileNeuralAmpModeler. Requires google-perftools-dev
    set(PROFILER 0) # disables google profiler in ConvolutionReverbTest, ProfileNeuralAmpModeler
endif()



set(FLAC_LIBS FLAC++.a FLAC.a ogg.a)





message(STATUS "src: CMAKE_CXX_COMPILER_ID: ${CMAKE_CXX_COMPILER_ID}")

if(CMAKE_COMPILER_IS_GNUCXX OR CMAKE_CXX_COMPILER_ID STREQUAL "Clang")

    set(TOOBAMP_GCC_ERROR_CONFIG)
    if(CMAKE_CXX_COMPILER_ID STREQUAL "Clang")
        set(TOOBAMP_GCC_ERROR_CONFIG "-Wno-psabi" "-Wall" "-pedantic" "-Wno-reorder" 
          "-Wno-deprecated-enum-enum-conversion")
    else() # if GCC
        set(TOOBAMP_GCC_ERROR_CONFIG "-Wno-psabi" "-Wall" "-pedantic" "-Wno-reorder"
            "-Wno-restrict" "-Wno-deprecated-enum-enum-conversion")
    endif()
    if(!TOOBAMP_PERMISSIVE_COMPILE)
        set(TOOBAMP_GCC_ERROR_CONFIG ${TOOBAMP_GCC_ERROR_CONFIG} "-Werror")
    endif()
        

    set(TOOBAMP_CXX_FLAGS_RELEASE ${CXX_ARCH_FLAGS} "-fvisibility=hidden")
    set(TOOBAMP_CXX_FLAGS_RELWITHDEBINFO "-DRELWITHDEBINFO --fvisibility=hidden")
    set(TOOBAMP_CXX_FLAGS_DEBUG "")
    if(CMAKE_BUILD_TYPE STREQUAL "Release")
        set(TOOBAMP_CXX_FLAGS ${TOOBAMP_CXX_FLAGS_RELEASE})
    elseif(CMAKE_BUILD_TYPE STREQUAL "RelWithDebInfo")
        set(TOOBAMP_CXX_FLAGS ${TOOBAMP_CXX_FLAGS_RELWITHDEBINFO})
    elseif(CMAKE_BUILD_TYPE STREQUAL "Debug")
        set(TOOBAMP_CXX_FLAGS ${TOOBAMP_CXX_FLAGS_DEBUG})
    endif()

    set(TOOBAMP_CXX_FLAGS ${TOOBAMP_CXX_FLAGS} ${TOOBAMP_GCC_ERROR_CONFIG})
endif()

message(STATUS "TOOBAMP_CXX_FLAGS: ${TOOBAMP_CXX_FLAGS}")


if(USE_NEURAL_MODELER_NAM_CORE)
    set(NAM_SOURCES
        namFixes/NoiseGate.cpp
        namFixes/NoiseGate.h
        namFixes/NamDSP.cpp
        namFixes/NamDSP.h
        namFixes/dsp_ex.cpp namFixes/dsp_ex.h

    )
else()

    set(NAM_SOURCES
        namFixes/NoiseGate.cpp
        namFixes/NoiseGate.h
        namFixes/NamDSP.cpp
        namFixes/NamDSP.h
        namFixes/dsp_ex.cpp namFixes/dsp_ex.h


        ../modules/NeuralAmpModelerCore/NAM/model_config.h
        ../modules/NeuralAmpModelerCore/NAM/slimmable.h
        ../modules/NeuralAmpModelerCore/NAM/conv1d.h
        ../modules/NeuralAmpModelerCore/NAM/film.h
        ../modules/NeuralAmpModelerCore/NAM/get_dsp.cpp
        ../modules/NeuralAmpModelerCore/NAM/ring_buffer.cpp
        ../modules/NeuralAmpModelerCore/NAM/wavenet
        ../modules/NeuralAmpModelerCore/NAM/wavenet/slimmable.h
        ../modules/NeuralAmpModelerCore/NAM/wavenet/detail.h
        ../modules/NeuralAmpModelerCore/NAM/wavenet/model.cpp
        ../modules/NeuralAmpModelerCore/NAM/wavenet/a2_fast.h
        ../modules/NeuralAmpModelerCore/NAM/wavenet/a2_fast.cpp
        ../modules/NeuralAmpModelerCore/NAM/wavenet/slimmable.cpp
        ../modules/NeuralAmpModelerCore/NAM/wavenet/model.h
        ../modules/NeuralAmpModelerCore/NAM/wavenet/params.h
        ../modules/NeuralAmpModelerCore/NAM/lstm.h
        ../modules/NeuralAmpModelerCore/NAM/util.h
        ../modules/NeuralAmpModelerCore/NAM/gating_activations.h
        ../modules/NeuralAmpModelerCore/NAM/dsp.cpp
        ../modules/NeuralAmpModelerCore/NAM/convnet.h
        ../modules/NeuralAmpModelerCore/NAM/conv1d.cpp
        ../modules/NeuralAmpModelerCore/NAM/container.h
        ../modules/NeuralAmpModelerCore/NAM/convnet.cpp
        ../modules/NeuralAmpModelerCore/NAM/registry.h
        ../modules/NeuralAmpModelerCore/NAM/ring_buffer.h
        ../modules/NeuralAmpModelerCore/NAM/container.cpp
        ../modules/NeuralAmpModelerCore/NAM/util.cpp
        ../modules/NeuralAmpModelerCore/NAM/activations.cpp
        ../modules/NeuralAmpModelerCore/NAM/version.h
        ../modules/NeuralAmpModelerCore/NAM/dsp.h
        ../modules/NeuralAmpModelerCore/NAM/activations.h
        ../modules/NeuralAmpModelerCore/NAM/lstm.cpp
        ../modules/NeuralAmpModelerCore/NAM/get_dsp.h
    )
endif()

# disable vartracking for TubeStageApproximation to avoid insane compile times.
set_source_files_properties(LsNumerics/TubeStageApproximation.cpp PROPERTIES COMPILE_FLAGS "-fno-var-tracking ")
set_source_files_properties(NeuralAmpModeler.cpp PROPERTIES COMPILE_FLAGS "-Wno-pedantic")

# Add source to this project's executable.


add_library(ToobAmpArch SHARED
    ${NAM_SOURCES}
    LsNumerics/PowerOfTwoResampler.hpp

    X86ProcessorCheck.hpp X86ProcessorCheck.cpp 

    ${CMAKE_CURRENT_BINARY_DIR}/ToobNoiseGateInfo.hpp
    ToobNoiseGate.cpp ToobNoiseGate.hpp

    ${CMAKE_CURRENT_BINARY_DIR}/ToobMixInfo.hpp
    ToobMix.cpp ToobMix.hpp

    ${CMAKE_CURRENT_BINARY_DIR}/ToobOtaCompressorInfo.hpp
    ToobOtaCompressor.cpp ToobOtaCompressor.hpp

    ${CMAKE_CURRENT_BINARY_DIR}/ToobDigitalCompressorInfo.hpp
    ToobDigitalCompressor.cpp ToobDigitalCompressor.hpp


    #OtaCompressor.cpp OtaCompressor.hpp

    ${CMAKE_CURRENT_BINARY_DIR}/ToobMultiEchoInfo.hpp
    ${CMAKE_CURRENT_BINARY_DIR}/ToobMultiEchoStereoInfo.hpp
    ToobMultiEcho.cpp ToobMultiEcho.hpp

    ${CMAKE_CURRENT_BINARY_DIR}/ToobWarmerInfo.hpp
    ToobWarmer.cpp ToobWarmer.hpp


    ${CMAKE_CURRENT_BINARY_DIR}/ToobTremoloInfo.hpp
    ToobTremolo.cpp ToobTremolo.hpp



    ${CMAKE_CURRENT_BINARY_DIR}/ToobGraphicEqInfo.hpp
    ToobGraphicEq.cpp ToobGraphicEq.hpp
    HoltersGraphicEq.cpp HoltersGraphicEq.hpp


    ${CMAKE_CURRENT_BINARY_DIR}/ToobVolumeInfo.hpp
    ToobVolume.cpp ToobVolume.hpp

    ${CMAKE_CURRENT_BINARY_DIR}/ToobToneInfo.hpp
    ${CMAKE_CURRENT_BINARY_DIR}/ToobToneStereoInfo.hpp
    ToobTone.cpp ToobTone.hpp


    record_plugins/ToobLoopers.cpp record_plugins/ToobLoopers.hpp
    ${CMAKE_CURRENT_BINARY_DIR}/ToobLooperFourInfo.hpp
    ${CMAKE_CURRENT_BINARY_DIR}/ToobLooperOneInfo.hpp

    record_plugins/ToobRecordMono.cpp record_plugins/ToobRecordMono.hpp
    ${CMAKE_CURRENT_BINARY_DIR}/ToobRecordMonoInfo.hpp
    ${CMAKE_CURRENT_BINARY_DIR}/ToobRecordStereoInfo.hpp
    record_plugins/ToobRingBuffer.hpp
    record_plugins/AudioFileBufferManager.cpp record_plugins/AudioFileBufferManager.hpp
    record_plugins/FfmpegDecoderStream.hpp record_plugins/FfmpegDecoderStream.cpp
    record_plugins/AudioDecoderStream.hpp record_plugins/AudioDecoderStream.cpp
    record_plugins/AudioBufferDecoderStream.hpp record_plugins/AudioBufferDecoderStream.cpp
    record_plugins/WavDecoderStream.hpp record_plugins/WavDecoderStream.cpp
    record_plugins/ResamplerDecoderStream.hpp record_plugins/ResamplerDecoderStream.cpp
    record_plugins/LoopParameters.cpp record_plugins/LoopParameters.hpp
    record_plugins/Lv2AudioFileProcessor.cpp record_plugins/Lv2AudioFileProcessor.hpp

    record_plugins/InputTrigger.hpp record_plugins/InputTrigger.cpp

    ${CMAKE_CURRENT_BINARY_DIR}/ToobPlayerInfo.hpp
    record_plugins/ToobPlayer.cpp record_plugins/ToobPlayer.hpp


    TemporaryFile.cpp TemporaryFile.hpp

    DebugPlot.cpp
    RmsMeterPort.hpp
    NamBackgroundProcessor.cpp NamBackgroundProcessor.hpp
    NeuralAmpModeler.cpp NeuralAmpModeler.h
    NeuralAmpModeler_Lv2Extensions.hpp

    nam_architecture.hpp

    lv2ext/filedialog.h

    FlacReader.cpp FlacReader.hpp
    Mp3Reader.hpp Mp3Reader.cpp
    minimp3_impl.cpp
    LsNumerics/SectionExecutionTrace.hpp LsNumerics/SectionExecutionTrace.cpp
    util.hpp util.cpp
    SvgPathWriter.hpp
    SvgPathWriter.cpp
    LsNumerics/Denorms.cpp LsNumerics/Denorms.hpp
    # LsNumerics/BinaryReader.hpp
    # LsNumerics/BinaryReader.cpp
    # LsNumerics/BinaryWriter.cpp
    # LsNumerics/BinaryWriter.hpp

    LsNumerics/FftConvolution.cpp
    LsNumerics/FftConvolution.hpp
    LsNumerics/StagedFft.cpp
    LsNumerics/StagedFft.hpp
    LsNumerics/ConvolutionReverb.cpp
    LsNumerics/ConvolutionReverb.hpp

    LsNumerics/AudioThreadToBackgroundQueue.hpp
    LsNumerics/AudioThreadToBackgroundQueue.cpp
    LsNumerics/LocklessQueue.hpp
    LsNumerics/LocklessQueue.cpp

    LsNumerics/FixedDelay.hpp



    ToobConvolutionReverb.cpp
    ToobConvolutionReverb.h
    CircularBuffer.h
    ToobFreeverb.cpp ToobFreeverb.h
    ToobDelay.cpp ToobDelay.h

    ${CMAKE_CURRENT_BINARY_DIR}/ToobPhaserInfo.hpp
    ToobPhaser.cpp ToobPhaser.hpp
    ToobChorus.cpp ToobChorus.h
    ToobFlanger.cpp ToobFlanger.h
    ToobTuner.cpp ToobTuner.h
    InputStage.cpp InputStage.h Plugin.cpp MidiProcessor.h MidiProcessor.cpp std.h
    InputPort.h CabSim.h CabSim.cpp CombFilter2.h DbDezipper.cpp DbDezipper.h
    CombFilter2.cpp
    restrict.hpp
    WavReader.hpp
    WavReader.cpp
    WavWriter.hpp
    WavWriter.cpp
    WavGuid.hpp
    WavGuid.cpp
    WavConstants.hpp WavConstants.cpp
    AudioData.cpp
    AudioData.hpp

    LsNumerics/InterpolatingDelay.cpp LsNumerics/InterpolatingDelay.hpp
    Ce2Chorus.cpp Ce2Chorus.hpp
    Tf2Flanger.cpp Tf2Flanger.hpp
    Filters/AudioFilter2.h
    Filters/FilterCoefficients2.h Filters/AudioFilter2.cpp OutputPort.h
    ToneStack.cpp ToneStack.h GainSection.cpp GainSection.h IDelay.h SagProcessor.h

    NamTonestack/tonestack_dsp.cpp NamTonestack/tonestack_dsp.h
    NamTonestack/ToneStack.cpp NamTonestack/ToneStack.h
    NamTonestack/RecursiveLinearFilter.cpp NamTonestack/RecursiveLinearFilter.h
    Toob3BandEq.cpp Toob3BandEq.h

    Filters/PeakingFilter2.cpp Filters/PeakingFilter2.h
    Filters/ShelvingFilter.cpp Filters/ShelvingFilter.h
    ParametricEq.cpp ParametricEq.hpp

    ${CMAKE_CURRENT_BINARY_DIR}/ToobParametricEqInfo.hpp
    ToobParametricEq.cpp ToobParametricEq.h

    NoiseGate.cpp NoiseGate.h
    GainStage.cpp GainStage.h
    WaveShapes.cpp WaveShapes.h
    PowerStage2.h PowerStage2.cpp
    SpectrumAnalyzer.h SpectrumAnalyzer.cpp
    ToobNeuralModel.h ToobNeuralModel.cpp
    ToobML.h ToobML.cpp
    json.hpp json.cpp
    json_variant.hpp json_variant.cpp
    Filters/ShelvingLowCutFilter2.h Filters/ShelvingLowCutFilter2.cpp
    Filters/FilterCoefficients.cpp Filters/FilterCoefficients.h
    Filters/Polynomial.cpp Filters/Polynomial.h
    Filters/DownsamplingLowpassFilter.cpp Filters/DownsamplingLowPassFilter.h
    Filters/AudioFilter3.cpp Filters/AudioFilter3.h
    Filters/LowPassFilter.cpp Filters/LowPassFilter.h
    Filters/HighPassFilter.cpp Filters/HighPassFilter.h
    Filters/AudioFilter.cpp Filters/AudioFilter.h
    Filters/ChebyshevDownsamplingFilter.h
    Filters/ChebyshevDownsamplingFilter.cpp
    iir/Biquad.cpp
    iir/RBJ.cpp
    iir/State.h
    iir/Custom.cpp
    iir/Biquad.h
    iir/Cascade.h
    iir/Types.h
    iir/PoleFilter.cpp
    iir/Common.h
    iir/PoleFilter.h
    iir/Layout.h
    iir/RBJ.h
    iir/MathSupplement.h
    iir/Cascade.cpp
    iir/Butterworth.cpp
    iir/ChebyshevII.h
    iir/ChebyshevI.cpp
    iir/ChebyshevI.h
    iir/Butterworth.h
    iir/Custom.h
    iir/ChebyshevII.cpp

    LsNumerics/Freeverb.cpp LsNumerics/Freeverb.hpp
    LsNumerics/ToneStackFilter.cpp LsNumerics/ToneStackFilter.h
    LsNumerics/LsMath.hpp LsNumerics/LsMath.cpp
    LsNumerics/PiecewiseChebyshevApproximation.hpp
    LsNumerics/PiecewiseChebyshevApproximation.cpp
    LsNumerics/LsChebyshevApproximation.hpp
    LsNumerics/LsChebyshevApproximation.cpp
    LsNumerics/LsPolynomial.hpp
    LsNumerics/InPlaceBilinearFilter.h
    LsNumerics/BaxandallToneStack.hpp
    LsNumerics/LsChebyshevPolynomial.cpp
    LsNumerics/Fft.hpp
    LsNumerics/Fft.cpp
    LsNumerics/Window.hpp
    LsNumerics/LsChebyshevPolynomial.hpp
    LsNumerics/LsRationalPolynomial.cpp
    LsNumerics/TubeStageApproximation.cpp
    LsNumerics/PiecewiseChebyshevApproximation.cpp
    LsNumerics/BaxandallToneStack.cpp
    LsNumerics/TubeStageApproximation.hpp
    LsNumerics/LsRationalPolynomial.hpp
    LsNumerics/LsPolynomial.cpp
    LsNumerics/PitchDetector.hpp
    LsNumerics/PitchDetector.cpp

)
# Eigen headers give deprecated-enum-enum-conversion error with GCC 12 and 13. 
target_compile_options(ToobAmpArch
    PUBLIC
    ${TOOBAMP_CXX_FLAGS}
)

if(CMAKE_DEB_HOST_ARCH STREQUAL "arm64")
    if(TOOB_AARCH_OPTIMIZATIONS STREQUAL "A76")
        set_target_properties(ToobAmpArch PROPERTIES OUTPUT_NAME "ToobAmp-a76")
    else()
        set_target_properties(ToobAmpArch PROPERTIES OUTPUT_NAME "ToobAmp-a72")
    endif()
elseif(CMAKE_DEB_HOST_ARCH STREQUAL "amd64")
    set_target_properties(ToobAmpArch PROPERTIES OUTPUT_NAME ${TOOBAMP_SO_VERSIONED_OUTPUT_NAME})
else()
    set_target_properties(ToobAmpArch PROPERTIES OUTPUT_NAME "ToobAmp")
endif()
set_target_properties(ToobAmpArch PROPERTIES PREFIX "")



target_link_options(ToobAmpArch PRIVATE
    -Wl,--version-script=${CMAKE_CURRENT_SOURCE_DIR}/ToobAmp.version
    -Wl,-z,nodelete
    -Wl,-uFLAC__stream_decoder_get_blocksize # demand-link plugin.
    -Wl,-uogg_sync_init # demand-link plugin.
)


target_link_libraries(ToobAmpArch
    #${DBUS_LIBRARIES}
    lv2_plugin
    NeuralAudio
    samplerate
    dl pthread
    ${Boost_LIBRARIES}
    ${FLAC_LIBS}
)

target_include_directories(ToobAmpArch PRIVATE
    ${CMAKE_CURRENT_BINARY_DIR}
    //${LV2C_INCLUDE_DIRS}
    ../modules
)
set_property(TARGET ToobAmpArch PROPERTY CXX_STANDARD 20)


####################################################
configure_file(ToobAmp.lv2/ttl.in/ToobNoiseGate.ttl.in ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobNoiseGate.ttl)

add_custom_command(
    OUTPUT ToobNoiseGateInfo.hpp # Treated as relative to CMAKE_CURRENT_BINARY_DIR
    COMMAND generate_lv2c_plugin_info
    http://two-play.com/plugins/toob-noise-gate
    --ttl ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/
    --out ${CMAKE_CURRENT_BINARY_DIR}/ToobNoiseGateInfo.hpp
    --class ToobNoiseGateInfo
    --namespace noise_gate_plugin
    --ui-base-class ToobNoiseGateUiBase
    --plugin-base-class ToobNoiseGateBase
    DEPENDS
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/manifest.ttl
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobNoiseGate.ttl
    generate_lv2c_plugin_info
)


configure_file(ToobAmp.lv2/ttl.in/ToobVolume.ttl.in ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobVolume.ttl)

add_custom_command(
    OUTPUT ToobVolumeInfo.hpp # Treated as relative to CMAKE_CURRENT_BINARY_DIR
    COMMAND generate_lv2c_plugin_info
    http://two-play.com/plugins/toob-volume
    --ttl ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/
    --out ${CMAKE_CURRENT_BINARY_DIR}/ToobVolumeInfo.hpp
    --class ToobVolumeInfo
    --namespace volume_plugin
    --ui-base-class ToobVolumeUiBase
    --plugin-base-class ToobVolumeBase
    DEPENDS
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/manifest.ttl
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobVolume.ttl
    generate_lv2c_plugin_info
)

configure_file(ToobAmp.lv2/ttl.in/ToobTone.ttl.in ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobTone.ttl)
configure_file(ToobAmp.lv2/ttl.in/ToobToneStereo.ttl.in ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobToneStereo.ttl)

add_custom_command(
    OUTPUT ToobToneInfo.hpp # Treated as relative to CMAKE_CURRENT_BINARY_DIR
    COMMAND generate_lv2c_plugin_info
    http://two-play.com/plugins/toob-tone
    --ttl ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/
    --out ${CMAKE_CURRENT_BINARY_DIR}/ToobToneInfo.hpp
    --class ToobToneInfo
    --namespace tone_plugin
    --ui-base-class ToobToneUiBase
    --plugin-base-class ToobToneBase
    DEPENDS
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/manifest.ttl
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobTone.ttl
    generate_lv2c_plugin_info
)
add_custom_command(
    OUTPUT ToobToneStereoInfo.hpp # Treated as relative to CMAKE_CURRENT_BINARY_DIR
    COMMAND generate_lv2c_plugin_info
    http://two-play.com/plugins/toob-tone-stereo
    --ttl ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/
    --out ${CMAKE_CURRENT_BINARY_DIR}/ToobToneStereoInfo.hpp
    --class ToobToneStereoInfo
    --namespace tone_plugin
    --ui-base-class ToobToneStereoUiBase
    --plugin-base-class ToobToneStereoBase
    DEPENDS
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/manifest.ttl
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobToneStereo.ttl
    generate_lv2c_plugin_info
)


configure_file(ToobAmp.lv2/ttl.in/ToobGraphicEq.ttl.in ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobGraphicEq.ttl)

add_custom_command(
    OUTPUT ToobGraphicEqInfo.hpp # Treated as relative to CMAKE_CURRENT_BINARY_DIR
    COMMAND generate_lv2c_plugin_info
    http://two-play.com/plugins/toob-graphiceq
    --ttl ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/
    --out ${CMAKE_CURRENT_BINARY_DIR}/ToobGraphicEqInfo.hpp
    --class ToobGraphicEqInfo
    --namespace graphiceq_plugin
    --ui-base-class ToobGraphicEqUiBase
    --plugin-base-class ToobGraphicEqBase
    DEPENDS
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/manifest.ttl
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobGraphicEq.ttl
    generate_lv2c_plugin_info
)

configure_file(ToobAmp.lv2/ttl.in/ToobPlayer.ttl.in ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobPlayer.ttl)

add_custom_command(
    OUTPUT ToobPlayerInfo.hpp # Treated as relative to CMAKE_CURRENT_BINARY_DIR
    COMMAND generate_lv2c_plugin_info
    http://two-play.com/plugins/toob-player
    --ttl ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/
    --out ${CMAKE_CURRENT_BINARY_DIR}/ToobPlayerInfo.hpp
    --class ToobPlayerInfo
    --namespace player_plugin
    --ui-base-class ToobPlayerUiBase
    --plugin-base-class ToobPlayerBase
    DEPENDS
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/manifest.ttl
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobPlayer.ttl
    generate_lv2c_plugin_info
)


configure_file(ToobAmp.lv2/ttl.in/ToobMix.ttl.in ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobMix.ttl)

add_custom_command(
    OUTPUT ToobMixInfo.hpp # Treated as relative to CMAKE_CURRENT_BINARY_DIR
    COMMAND generate_lv2c_plugin_info
    http://two-play.com/plugins/toob-mix
    --ttl ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/
    --out ${CMAKE_CURRENT_BINARY_DIR}/ToobMixInfo.hpp
    --class ToobMixInfo
    --namespace mix_plugin
    --ui-base-class ToobMixUiBase
    --plugin-base-class ToobMixBase
    DEPENDS
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/manifest.ttl
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobMix.ttl
    generate_lv2c_plugin_info
)

configure_file(ToobAmp.lv2/ttl.in/ToobOtaCompressor.ttl.in ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobOtaCompressor.ttl)

add_custom_command(
    OUTPUT ToobOtaCompressorInfo.hpp # Treated as relative to CMAKE_CURRENT_BINARY_DIR
    COMMAND generate_lv2c_plugin_info
    http://two-play.com/plugins/toob-compressor
    --ttl ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/
    --out ${CMAKE_CURRENT_BINARY_DIR}/ToobOtaCompressorInfo.hpp
    --class ToobOtaCompressorInfo
    --namespace compressor_plugin
    --ui-base-class ToobOtaCompressorUiBase
    --plugin-base-class ToobOtaCompressorBase
    DEPENDS
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/manifest.ttl
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobOtaCompressor.ttl
    generate_lv2c_plugin_info
)

    configure_file(ToobAmp.lv2/ttl.in/ToobDigitalCompressor.ttl.in ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobDigitalCompressor.ttl)

    add_custom_command(
        OUTPUT ToobDigitalCompressorInfo.hpp # Treated as relative to CMAKE_CURRENT_BINARY_DIR
        COMMAND generate_lv2c_plugin_info
        http://two-play.com/plugins/toob-digital-compressor
        --ttl ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/
        --out ${CMAKE_CURRENT_BINARY_DIR}/ToobDigitalCompressorInfo.hpp
        --class ToobDigitalCompressorInfo
        --namespace compressor_plugin
        --ui-base-class ToobDigitalCompressorUiBase
        --plugin-base-class ToobDigitalCompressorBase
        DEPENDS
        ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/manifest.ttl
        ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobDigitalCompressor.ttl
        generate_lv2c_plugin_info
    )



configure_file(ToobAmp.lv2/ttl.in/ToobWarmer.ttl.in ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobWarmer.ttl)

add_custom_command(
    OUTPUT ToobWarmerInfo.hpp # Treated as relative to CMAKE_CURRENT_BINARY_DIR
    COMMAND generate_lv2c_plugin_info
    http://two-play.com/plugins/toob-warmer
    --ttl ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/
    --out ${CMAKE_CURRENT_BINARY_DIR}/ToobWarmerInfo.hpp
    --class ToobWarmerInfo
    --namespace warmer_plugin
    --ui-base-class ToobWarmerUiBase
    --plugin-base-class ToobWarmerBase
    DEPENDS
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/manifest.ttl
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobWarmer.ttl
    generate_lv2c_plugin_info
)


configure_file(ToobAmp.lv2/ttl.in/ToobMultiEcho.ttl.in ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobMultiEcho.ttl)
configure_file(ToobAmp.lv2/ttl.in/ToobMultiEchoStereo.ttl.in ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobMultiEchoStereo.ttl)

add_custom_command(
    OUTPUT ToobMultiEchoInfo.hpp # Treated as relative to CMAKE_CURRENT_BINARY_DIR
    COMMAND generate_lv2c_plugin_info
    http://two-play.com/plugins/toob-multi-echo
    --ttl ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/
    --out ${CMAKE_CURRENT_BINARY_DIR}/ToobMultiEchoInfo.hpp
    --class ToobMultiEchoInfo
    --namespace multi_echo_plugin
    --ui-base-class ToobMultiEchoUiBase
    --plugin-base-class ToobMultiEchoBase
    DEPENDS
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/manifest.ttl
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobMultiEcho.ttl
    generate_lv2c_plugin_info
)
add_custom_command(
    OUTPUT ToobMultiEchoStereoInfo.hpp # Treated as relative to CMAKE_CURRENT_BINARY_DIR
    COMMAND generate_lv2c_plugin_info
    http://two-play.com/plugins/toob-multi-echo-stereo
    --ttl ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/
    --out ${CMAKE_CURRENT_BINARY_DIR}/ToobMultiEchoStereoInfo.hpp
    --class ToobMultiEchoStereoInfo
    --namespace multi_echo_plugin
    --ui-base-class ToobMultiEchoStereoUiBase
    --plugin-base-class ToobMultiEchoStereoBase
    DEPENDS
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/manifest.ttl
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobMultiEchoStereo.ttl
    generate_lv2c_plugin_info
)

configure_file(ToobAmp.lv2/ttl.in/ToobTremolo.ttl.in ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobTremolo.ttl)

add_custom_command(
    OUTPUT ToobTremoloInfo.hpp # Treated as relative to CMAKE_CURRENT_BINARY_DIR
    COMMAND generate_lv2c_plugin_info
    http://two-play.com/plugins/toob-tremolo
    --ttl ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/
    --out ${CMAKE_CURRENT_BINARY_DIR}/ToobTremoloInfo.hpp
    --class ToobTremoloInfo
    --namespace tremolo_plugin
    --ui-base-class ToobTremoloUiBase
    --plugin-base-class ToobTremoloBase
    DEPENDS
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/manifest.ttl
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobTremolo.ttl
    generate_lv2c_plugin_info
)

configure_file(ToobAmp.lv2/ttl.in/ToobTremoloMono.ttl.in ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobTremoloMono.ttl)

add_custom_command(
    OUTPUT ToobTremoloMonoInfo.hpp # Treated as relative to CMAKE_CURRENT_BINARY_DIR
    COMMAND generate_lv2c_plugin_info
    http://two-play.com/plugins/toob-tremolo
    --ttl ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/
    --out ${CMAKE_CURRENT_BINARY_DIR}/ToobTremoloMonoInfo.hpp
    --class ToobTremoloMonoInfo
    --namespace tremolo_plugin
    --ui-base-class ToobTremoloMonoUiBase
    --plugin-base-class ToobTremoloMonoBase
    DEPENDS
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/manifest.ttl
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobTremoloMono.ttl
    generate_lv2c_plugin_info
)





configure_file(ToobAmp.lv2/ttl.in/ToobLooperFour.ttl.in ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobLooperFour.ttl)
configure_file(ToobAmp.lv2/ttl.in/ToobLooperOne.ttl.in ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobLooperOne.ttl)

add_custom_command(
    OUTPUT ToobLooperFourInfo.hpp # Treated as relative to CMAKE_CURRENT_BINARY_DIR
    COMMAND generate_lv2c_plugin_info
    http://two-play.com/plugins/toob-looper-four
    --ttl ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/
    --out ${CMAKE_CURRENT_BINARY_DIR}/ToobLooperFourInfo.hpp
    --class ToobLooperFourInfo
    --namespace record_plugin
    --ui-base-class ToobLooperFourUiBase
    --plugin-base-class ToobLooperFourBase
    DEPENDS
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/manifest.ttl
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobLooperFour.ttl
    generate_lv2c_plugin_info
)


add_custom_command(
    OUTPUT ${CMAKE_CURRENT_BINARY_DIR}/ToobLooperOneInfo.hpp # Treated as relative to CMAKE_CURRENT_BINARY_DIR
    COMMAND generate_lv2c_plugin_info
    http://two-play.com/plugins/toob-looper-one
    --ttl ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/
    --out ${CMAKE_CURRENT_BINARY_DIR}/ToobLooperOneInfo.hpp
    --class LooperOneInfo
    --namespace record_plugin
    --ui-base-class ToobLooperOneUiBase
    --plugin-base-class ToobLooperOneBase
    DEPENDS
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/manifest.ttl
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobLooperOne.ttl
    generate_lv2c_plugin_info
)


configure_file(ToobAmp.lv2/ttl.in/ToobRecordMono.ttl.in ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobRecordMono.ttl)
configure_file(ToobAmp.lv2/ttl.in/ToobRecordStereo.ttl.in ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobRecordStereo.ttl)






add_custom_command(
    OUTPUT ToobRecordMonoInfo.hpp # Treated as relative to CMAKE_CURRENT_BINARY_DIR
    COMMAND generate_lv2c_plugin_info
    http://two-play.com/plugins/toob-record-mono
    --ttl ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/
    --out ${CMAKE_CURRENT_BINARY_DIR}/ToobRecordMonoInfo.hpp
    --class MonoToobRecordInfo
    --namespace record_plugin
    --ui-base-class MonoRecordPluginUiInfo
    --plugin-base-class MonoRecordPluginBase
    DEPENDS
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/manifest.ttl
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobRecordMono.ttl
    generate_lv2c_plugin_info
)

add_custom_command(
    OUTPUT ToobRecordStereoInfo.hpp # Treated as relative to CMAKE_CURRENT_BINARY_DIR
    COMMAND generate_lv2c_plugin_info
    http://two-play.com/plugins/toob-record-stereo
    --ttl ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/
    --out ${CMAKE_CURRENT_BINARY_DIR}/ToobRecordStereoInfo.hpp
    --class StereoRecordStereoInfo
    --namespace record_plugin
    --ui-base-class StereoRecordPluginUiInfo
    --plugin-base-class StereoRecordPluginBase
    DEPENDS
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/manifest.ttl
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobRecordStereo.ttl
    generate_lv2c_plugin_info
)


configure_file(ToobAmp.lv2/ttl.in/ToobNeuralAmpModeler.ttl.in ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobNeuralAmpModeler.ttl)
add_custom_command(
    OUTPUT ToobNeuralAmpModelerInfo.hpp # Treated as relative to CMAKE_CURRENT_BINARY_DIR
    COMMAND generate_lv2c_plugin_info
    http://two-play.com/plugins/toob-nam
    --ttl ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/
    --out ${CMAKE_CURRENT_BINARY_DIR}/ToobNeuralAmpModelerInfo.hpp
    --class NeuralAmpModelerInfo
    DEPENDS
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/manifest.ttl
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobNeuralAmpModeler.ttl
    generate_lv2c_plugin_info
)




configure_file(ToobAmp.lv2/ttl.in/CabIR.ttl.in ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/CabIR.ttl)

add_custom_command(
    OUTPUT CabIRInfo.hpp # Treated as relative to CMAKE_CURRENT_BINARY_DIR
    COMMAND generate_lv2c_plugin_info
    http://two-play.com/plugins/toob-cab-ir
    --ttl ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/
    --out ${CMAKE_CURRENT_BINARY_DIR}/CabIRInfo.hpp
    --class CabIRInfo
    DEPENDS
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/manifest.ttl
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/CabIR.ttl
    generate_lv2c_plugin_info
)



configure_file(ToobAmp.lv2/ttl.in/ConvolutionReverb.ttl.in ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ConvolutionReverb.ttl)
add_custom_command(
    OUTPUT ConvolutionReverbInfo.hpp # Treated as relative to CMAKE_CURRENT_BINARY_DIR
    COMMAND generate_lv2c_plugin_info
    http://two-play.com/plugins/toob-convolution-reverb
    --ttl ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/
    --out ${CMAKE_CURRENT_BINARY_DIR}/ConvolutionReverbInfo.hpp
    --class ConvolutionReverbInfo
    DEPENDS
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/manifest.ttl
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ConvolutionReverb.ttl
    generate_lv2c_plugin_info
)

configure_file(ToobAmp.lv2/ttl.in/ConvolutionReverbStereo.ttl.in ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ConvolutionReverbStereo.ttl)
add_custom_command(
    OUTPUT ConvolutionReverbStereoInfo.hpp # Treated as relative to CMAKE_CURRENT_BINARY_DIR
    COMMAND generate_lv2c_plugin_info
    http://two-play.com/plugins/toob-convolution-reverb-stereo
    --ttl ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/
    --out ${CMAKE_CURRENT_BINARY_DIR}/ConvolutionReverbStereoInfo.hpp
    --class ConvolutionReverbStereoInfo
    DEPENDS
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/manifest.ttl
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ConvolutionReverbStereo.ttl
    generate_lv2c_plugin_info
)



configure_file(ToobAmp.lv2/ttl.in/ToobTuner.ttl.in ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobTuner.ttl)
add_custom_command(
    OUTPUT ToobTunerInfo.hpp # Treated as relative to CMAKE_CURRENT_BINARY_DIR
    COMMAND generate_lv2c_plugin_info
    http://two-play.com/plugins/toob-tuner
    --ttl ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/
    --out ${CMAKE_CURRENT_BINARY_DIR}/ToobTunerInfo.hpp
    --class ToobTunerInfo
    DEPENDS
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/manifest.ttl
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobTuner.ttl
    generate_lv2c_plugin_info
)

configure_file(ToobAmp.lv2/ttl.in/SpectrumAnalyzer.ttl.in ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/SpectrumAnalyzer.ttl)
add_custom_command(
    OUTPUT SpectrumAnalyzerInfo.hpp # Treated as relative to CMAKE_CURRENT_BINARY_DIR
    COMMAND generate_lv2c_plugin_info
    http://two-play.com/plugins/toob-spectrum
    --ttl ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/
    --out ${CMAKE_CURRENT_BINARY_DIR}/SpectrumAnalyzerInfo.hpp
    --class SpectrumAnalyzerInfo
    DEPENDS
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/manifest.ttl
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/SpectrumAnalyzer.ttl
    generate_lv2c_plugin_info
)

configure_file(ToobAmp.lv2/ttl.in/ToobML.ttl.in ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobML.ttl)
add_custom_command(
    OUTPUT ToobMLInfo.hpp # Treated as relative to CMAKE_CURRENT_BINARY_DIR
    COMMAND generate_lv2c_plugin_info
    http://two-play.com/plugins/toob-ml
    --ttl ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/
    --out ${CMAKE_CURRENT_BINARY_DIR}/ToobMLInfo.hpp
    --class ToobMLInfo
    DEPENDS
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/manifest.ttl
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobML.ttl
    generate_lv2c_plugin_info
)


configure_file(ToobAmp.lv2/ttl.in/ToobFreeverb.ttl.in ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobFreeverb.ttl)
add_custom_command(
    OUTPUT ToobFreeverbInfo.hpp # Treated as relative to CMAKE_CURRENT_BINARY_DIR
    COMMAND generate_lv2c_plugin_info
    http://two-play.com/plugins/toob-freeverb
    --ttl ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/
    --out ${CMAKE_CURRENT_BINARY_DIR}/ToobFreeverbInfo.hpp
    --class ToobFreeverbInfo
    DEPENDS
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/manifest.ttl
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobFreeverb.ttl
    generate_lv2c_plugin_info
)


configure_file(ToobAmpVersion.hpp.in ${CMAKE_CURRENT_BINARY_DIR}/ToobAmpVersion.hpp)

configure_file(ToobAmp.lv2/ttl.in/ToneStack.ttl.in ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToneStack.ttl)
add_custom_command(
    OUTPUT ToneStackInfo.hpp # Treated as relative to CMAKE_CURRENT_BINARY_DIR
    COMMAND generate_lv2c_plugin_info
    http://two-play.com/plugins/toob-tone-stack
    --ttl ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/
    --out ${CMAKE_CURRENT_BINARY_DIR}/ToneStackInfo.hpp
    --class ToneStackPluginInfo
    DEPENDS
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/manifest.ttl
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToneStack.ttl
    generate_lv2c_plugin_info
)

configure_file(ToobAmp.lv2/ttl.in/Toob3BandEq.ttl.in ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/Toob3BandEq.ttl)
configure_file(ToobAmp.lv2/ttl.in/Toob3BandEqStereo.ttl.in ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/Toob3BandEqStereo.ttl)
add_custom_command(
    OUTPUT Toob3BandEqInfo.hpp # Treated as relative to CMAKE_CURRENT_BINARY_DIR
    COMMAND generate_lv2c_plugin_info
    http://two-play.com/plugins/toob-three-band-eq-stereo
    --ttl ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/
    --out ${CMAKE_CURRENT_BINARY_DIR}/Toob3BandEqInfo.hpp
    --class Toob3BandEqPluginInfo
    DEPENDS
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/manifest.ttl
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/Toob3BandEqStereo.ttl
    generate_lv2c_plugin_info
)
configure_file(ToobAmp.lv2/ttl.in/ToobParametricEq.ttl.in ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobParametricEq.ttl)
configure_file(ToobAmp.lv2/ttl.in/ToobParametricEqStereo.ttl.in ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobParametricEqStereo.ttl)
add_custom_command(
    OUTPUT ToobParametricEqInfo.hpp # Treated as relative to CMAKE_CURRENT_BINARY_DIR
    COMMAND generate_lv2c_plugin_info
    http://two-play.com/plugins/toob-parametric-eq-stereo
    --ttl ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/
    --out ${CMAKE_CURRENT_BINARY_DIR}/ToobParametricEqInfo.hpp
    --class ToobParametricEqPluginInfo
    --plugin-base-class ToobParametricEqBase
    DEPENDS
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/manifest.ttl
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobParametricEqStereo.ttl
    generate_lv2c_plugin_info
)

configure_file(ToobAmp.lv2/ttl.in/ToobFlanger.ttl.in ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobFlanger.ttl)
add_custom_command(
    OUTPUT Tf2FlangerInfo.hpp # Treated as relative to CMAKE_CURRENT_BINARY_DIR
    COMMAND generate_lv2c_plugin_info
    http://two-play.com/plugins/toob-flanger
    --ttl ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/
    --out ${CMAKE_CURRENT_BINARY_DIR}/Tf2FlangerInfo.hpp
    --class Tf2FlangerPluginInfo
    DEPENDS
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/manifest.ttl
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobFlanger.ttl
    generate_lv2c_plugin_info
)

configure_file(ToobAmp.lv2/ttl.in/ToobFlangerStereo.ttl.in ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobFlangerStereo.ttl)
add_custom_command(
    OUTPUT Tf2FlangerStereoInfo.hpp # Treated as relative to CMAKE_CURRENT_BINARY_DIR
    COMMAND generate_lv2c_plugin_info
    http://two-play.com/plugins/toob-flanger-stereo
    --ttl ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/
    --out ${CMAKE_CURRENT_BINARY_DIR}/Tf2FlangerStereoInfo.hpp
    --class Tf2FlangerStereoPluginInfo
    DEPENDS
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/manifest.ttl
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobFlangerStereo.ttl
    generate_lv2c_plugin_info
)



configure_file(ToobAmp.lv2/ttl.in/manifest.ttl.in ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/manifest.ttl)

configure_file(ToobAmp.lv2/ttl.in/CabSim.ttl.in ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/CabSim.ttl)
add_custom_command(
    OUTPUT CabSimInfo.hpp # Treated as relative to CMAKE_CURRENT_BINARY_DIR
    COMMAND generate_lv2c_plugin_info
    http://two-play.com/plugins/toob-cab-sim
    --ttl ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/
    --out ${CMAKE_CURRENT_BINARY_DIR}/CabSimInfo.hpp
    --class CabSimPluginInfo
    DEPENDS
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/manifest.ttl
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/CabSim.ttl
    generate_lv2c_plugin_info
)

configure_file(ToobAmp.lv2/ttl.in/ToobPhaser.ttl.in ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobPhaser.ttl)

add_custom_command(
    OUTPUT ToobPhaserInfo.hpp # Treated as relative to CMAKE_CURRENT_BINARY_DIR
    COMMAND generate_lv2c_plugin_info
    http://two-play.com/plugins/toob-phaser
    --ttl ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/
    --out ${CMAKE_CURRENT_BINARY_DIR}/ToobPhaserInfo.hpp
    --class ToobPhaserInfo
    --namespace phaser_plugin
    --ui-base-class ToobPhaserUiBase
    --plugin-base-class ToobPhaserBase
    DEPENDS
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/manifest.ttl
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobPhaser.ttl
    generate_lv2c_plugin_info
)


configure_file(ToobAmp.lv2/ttl.in/ToobDelay.ttl.in ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobDelay.ttl)
add_custom_command(
    OUTPUT ToobDelayInfo.hpp # Treated as relative to CMAKE_CURRENT_BINARY_DIR
    COMMAND generate_lv2c_plugin_info
    http://two-play.com/plugins/toob-delay
    --ttl ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/
    --out ${CMAKE_CURRENT_BINARY_DIR}/ToobDelayInfo.hpp
    --class ToobDelayPluginInfo
    DEPENDS
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/manifest.ttl
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobDelay.ttl
    generate_lv2c_plugin_info
)

configure_file(ToobAmp.lv2/ttl.in/ToobChorus.ttl.in ToobAmp.lv2/ToobChorus.ttl)
add_custom_command(
    OUTPUT ToobChorusInfo.hpp # Treated as relative to CMAKE_CURRENT_BINARY_DIR
    COMMAND generate_lv2c_plugin_info
    http://two-play.com/plugins/toob-chorus
    --ttl ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/
    --out ${CMAKE_CURRENT_BINARY_DIR}/ToobChorusInfo.hpp
    --class ToobChorusPluginInfo
    DEPENDS
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/manifest.ttl
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ToobChorus.ttl
    generate_lv2c_plugin_info
)

configure_file(ToobAmp.lv2/ttl.in/InputStage.ttl.in ToobAmp.lv2/InputStage.ttl)
add_custom_command(
    OUTPUT InputStageInfo.hpp # Treated as relative to CMAKE_CURRENT_BINARY_DIR
    COMMAND generate_lv2c_plugin_info
    http://two-play.com/plugins/toob-input_stage
    --ttl ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/
    --out ${CMAKE_CURRENT_BINARY_DIR}/InputStageInfo.hpp
    --class InputStagePluginInfo
    DEPENDS
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/manifest.ttl
    ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/InputStage.ttl
    generate_lv2c_plugin_info
)
configure_file(ToobAmp.lv2/ttl.in/PowerStage2.ttl.in ToobAmp.lv2/PowerStage2.ttl)


if(TOOB_BUILD_UI)
    add_library(ToobAmpUI SHARED
        ${CMAKE_CURRENT_BINARY_DIR}/ToobAmpVersion.hpp
        ${CMAKE_CURRENT_BINARY_DIR}/ToobNoiseGateInfo.hpp
        ToobNoiseGateUi.cpp

        ${CMAKE_CURRENT_BINARY_DIR}/ToobMixInfo.hpp
        ToobMixUi.cpp

        ${CMAKE_CURRENT_BINARY_DIR}/ToobOtaCompressorInfo.hpp
        ToobOtaCompressorUi.cpp

        ${CMAKE_CURRENT_BINARY_DIR}/ToobDigitalCompressorInfo.hpp
        ToobDigitalCompressorUi.cpp


        ${CMAKE_CURRENT_BINARY_DIR}/ToobMultiEchoInfo.hpp
        ToobMultiEchoUi.cpp

        ${CMAKE_CURRENT_BINARY_DIR}/ToobMultiEchoStereoInfo.hpp
        ToobMultiEchoStereoUi.cpp

        ${CMAKE_CURRENT_BINARY_DIR}/ToobWarmerInfo.hpp
        ToobWarmerUi.cpp

        ${CMAKE_CURRENT_BINARY_DIR}/ToobTremoloInfo.hpp
        ToobTremoloUi.cpp

        ${CMAKE_CURRENT_BINARY_DIR}/ToobToneInfo.hpp
        ToobToneUi.cpp

        ${CMAKE_CURRENT_BINARY_DIR}/ToobToneStereoInfo.hpp
        ToobToneStereoUi.cpp



        ${CMAKE_CURRENT_BINARY_DIR}/ToobTremoloMonoInfo.hpp
        ToobTremoloMonoUi.cpp


        ${CMAKE_CURRENT_BINARY_DIR}/ToobGraphicEqInfo.hpp
        ToobGraphicEqUi.cpp



        ${CMAKE_CURRENT_BINARY_DIR}/ToobVolumeInfo.hpp
        ToobVolumeUi.cpp

        ${CMAKE_CURRENT_BINARY_DIR}/ToobGraphicEqInfo.hpp
        ToobGraphicEqUi.cpp

        ${CMAKE_CURRENT_BINARY_DIR}/ToobRecordMonoInfo.hpp
        ${CMAKE_CURRENT_BINARY_DIR}/ToobRecordStereoInfo.hpp
        ${CMAKE_CURRENT_BINARY_DIR}/ToobLooperFourInfo.hpp
        ${CMAKE_CURRENT_BINARY_DIR}/ToobLooperOneInfo.hpp
        record_plugins/ToobRecordMonoUi.cpp
        record_plugins/ToobRecordStereoUi.cpp
        record_plugins/ToobLooperFourUi.cpp
        record_plugins/ToobLooperOneUi.cpp


        ${CMAKE_CURRENT_BINARY_DIR}/ToobNeuralAmpModelerInfo.hpp
        ToobNeuralAmpModelerUi.cpp

        ${CMAKE_CURRENT_BINARY_DIR}/CabIRInfo.hpp
        CabIRUi.cpp

        ${CMAKE_CURRENT_BINARY_DIR}/ConvolutionReverbStereoInfo.hpp
        ConvolutionReverbStereoUi.cpp

        ${CMAKE_CURRENT_BINARY_DIR}/ConvolutionReverbInfo.hpp
        ConvolutionReverbUi.cpp

        ${CMAKE_CURRENT_BINARY_DIR}/ToobTunerInfo.hpp
        ToobTunerUi.cpp

        ${CMAKE_CURRENT_BINARY_DIR}/SpectrumAnalyzerInfo.hpp
        SpectrumAnalyzerUi.cpp

        ${CMAKE_CURRENT_BINARY_DIR}/ToobMLInfo.hpp
        ToobMlUi.cpp

        ${CMAKE_CURRENT_BINARY_DIR}/ToobFreeverbInfo.hpp
        ToobFreeverbUi.cpp


        ${CMAKE_CURRENT_BINARY_DIR}/Tf2FlangerInfo.hpp
        Tf2FlangerUi.cpp

        ${CMAKE_CURRENT_BINARY_DIR}/Tf2FlangerStereoInfo.hpp
        Tf2FlangerStereoUi.cpp

        ${CMAKE_CURRENT_BINARY_DIR}/ToneStackInfo.hpp
        ToneStackUi.cpp



        ${CMAKE_CURRENT_BINARY_DIR}/Toob3BandEqInfo.hpp
        Toob3BandEqUi.cpp

        ${CMAKE_CURRENT_BINARY_DIR}/ToobParametricEqInfo.hpp
        ToobParametricEqUi.cpp


        ${CMAKE_CURRENT_BINARY_DIR}/CabSimInfo.hpp
        CabSimUi.cpp

        ${CMAKE_CURRENT_BINARY_DIR}/ToobChorusInfo.hpp
        ToobChorusUi.cpp

        ${CMAKE_CURRENT_BINARY_DIR}/ToobDelayInfo.hpp
        ToobDelayUi.cpp

        ${CMAKE_CURRENT_BINARY_DIR}/ToobPhaserInfo.hpp
        ToobPhaserUi.cpp


        ${CMAKE_CURRENT_BINARY_DIR}/InputStageInfo.hpp
        InputStageUi.cpp

        AboutDialog.hpp AboutDialog.cpp
        ToobUi.hpp ToobUi.cpp

    )
    set_target_properties(ToobAmpUI PROPERTIES OUTPUT_NAME "ToobAmpUI")
    set_target_properties(ToobAmpUI PROPERTIES PREFIX "")

    target_link_options(ToobAmpUI PRIVATE
        -Wl,--version-script=${CMAKE_CURRENT_SOURCE_DIR}/ToobAmpUi.version
        -Wl,-z,nodelete
    )



    target_include_directories(
        ToobAmpUI PRIVATE
        ${LV2C_INCLUDE_DIRS}
        ${CMAKE_CURRENT_BINARY_DIR}
    )
    target_link_libraries(
        ToobAmpUI PRIVATE
        lv2c lv2c_ui
    )

    install(TARGETS ToobAmpUI
        LIBRARY DESTINATION /usr/lib/lv2/ToobAmp.lv2
        PERMISSIONS OWNER_READ OWNER_WRITE OWNER_EXECUTE GROUP_READ GROUP_EXECUTE WORLD_READ WORLD_EXECUTE
    )

endif()
# Requires update of wavnet_t.hpp to synch with latest NAM Core fork.
# add_executable(NamTTest 
#     NamTTestMain.cpp
# )

# target_link_libraries(NamTTest PRIVATE namSources)

# add_test(NamTTest Nam_T_Test)


# Tests.
add_executable(FftTest
    LsNumerics/FftTest.cpp
    LsNumerics/CacheInfo.hpp
    LsNumerics/Fft.hpp
    LsNumerics/Fft.cpp
    LsNumerics/StagedFft.hpp
    LsNumerics/StagedFft.cpp
    LsNumerics/Window.hpp
    TestAssert.hpp
)

add_test(FftTest FftTest)

add_executable(PowerOfTwoResamplerTest
    LsNumerics/PowerOfTwoResampler.hpp
    LsNumerics/PowerOfTwoResamplerTest.cpp
    TestAssert.hpp
)

add_test(PowerOfTwoResamplerTest PowerOfTwoResamplerTest)

add_executable(ResamplerTest
    LsNumerics/MotorolaResampler.hpp
    LsNumerics/ResamplerTest.cpp
    AudioData.cpp AudioData.hpp
    WavWriter.cpp WavWriter.hpp
    WavGuid.cpp WavGuid.hpp
    Filters/ChebyshevDownsamplingFilter.cpp Filters/ChebyshevDownsamplingFilter.cpp
    iir/ChebyshevI.h
    iir/ChebyshevI.cpp
    iir/Biquad.cpp
    iir/Biquad.h
    iir/Cascade.h
    iir/Types.h
    iir/PoleFilter.cpp
    iir/Common.h
    iir/PoleFilter.h
    iir/Cascade.cpp
    iir/Biquad.cpp
    WavConstants.cpp
    TestAssert.hpp
)

target_link_libraries(ResamplerTest PRIVATE samplerate)

add_test(FftTest FftTest)


add_executable(BaxandallToneStackTest
    TestAssert.hpp
    LsNumerics/BaxandallToneStackTest.cpp
    LsNumerics/BaxandallToneStack.cpp LsNumerics/BaxandallToneStack.hpp
    LsNumerics/LsPolynomial.cpp LsNumerics/LsPolynomial.hpp
)

add_test(BaxandallToneStackTest BaxandallToneStackTest)



add_executable(PlayerTest
    record_plugins/Lv2AudioFileProcessor.hpp record_plugins/Lv2AudioFileProcessor.cpp
    record_plugins/Lv2AudioFileProcessorTest.cpp
    record_plugins/AudioFileBufferManager.hpp record_plugins/AudioFileBufferManager.cpp
    record_plugins/FfmpegDecoderStream.hpp record_plugins/FfmpegDecoderStream.cpp
    record_plugins/AudioDecoderStream.hpp record_plugins/AudioDecoderStream.cpp
    record_plugins/ResamplerDecoderStream.hpp record_plugins/ResamplerDecoderStream.cpp
    record_plugins/WavDecoderStream.hpp record_plugins/WavDecoderStream.cpp
    record_plugins/AudioBufferDecoderStream.hpp record_plugins/AudioBufferDecoderStream.cpp
    record_plugins/LoopParameters.cpp record_plugins/LoopParameters.hpp
    json.hpp json.cpp
    util.cpp util.hpp
    json_variant.hpp json_variant.cpp
    TemporaryFile.hpp TemporaryFile.cpp

    WavReader.hpp
    WavReader.cpp
    FlacReader.hpp FlacReader.cpp
    Mp3Reader.hpp Mp3Reader.cpp
    minimp3_impl.cpp
    WavWriter.hpp
    WavWriter.cpp
    WavGuid.hpp
    WavGuid.cpp
    WavConstants.hpp WavConstants.cpp

)

target_link_libraries(PlayerTest PRIVATE ${FLAC_LIBS})

add_test(PlayerTest PlayerTest)



# Exports no longer available.
# add_executable(TestMlModels
#     CheckMlModels.cpp
# )
# target_link_libraries(
#     TestMlModels 
#     ToobAmp
# )

# add_test(TestMlModels TestMlModels)


add_library(BalancedConvolution STATIC
    LsNumerics/SectionExecutionTrace.hpp LsNumerics/SectionExecutionTrace.cpp

    # LsNumerics/BinaryReader.hpp
    # LsNumerics/BinaryReader.cpp
    # LsNumerics/BinaryWriter.cpp
    # LsNumerics/BinaryWriter.hpp

    LsNumerics/FftConvolution.cpp
    LsNumerics/FftConvolution.hpp
    LsNumerics/StagedFft.cpp
    LsNumerics/StagedFft.hpp
    LsNumerics/ConvolutionReverb.cpp
    LsNumerics/ConvolutionReverb.hpp

    LsNumerics/AudioThreadToBackgroundQueue.hpp
    LsNumerics/AudioThreadToBackgroundQueue.cpp
    LsNumerics/LocklessQueue.hpp
    LsNumerics/LocklessQueue.cpp

    LsNumerics/FixedDelay.hpp

    util.hpp util.cpp
    #rtkit.h rtkit.cpp


)

target_link_libraries(BalancedConvolution
    #${DBUS_LIBRARIES} 
    pthread boost_iostreams.a z.a)


# Can't access ToobAmp.so exports anymore.
# add_executable(TestFlac 
#     TestFlac.cpp
#     FlacReader.hpp
#     )

# target_link_libraries(TestFlac PRIVATE  ToobAmp
# )


add_executable(ConvolutionReverbTest
    LsNumerics/SectionExecutionTrace.hpp LsNumerics/SectionExecutionTrace.cpp

    util.hpp util.cpp
    TestAssert.hpp
    CommandLineParser.hpp
    LsNumerics/LagrangeInterpolator.hpp
    AudioData.hpp
    AudioData.cpp
    WavConstants.hpp WavConstants.cpp
    WavGuid.hpp WavGuid.cpp
    iir/ChebyshevI.cpp
    iir/ChebyshevI.h
    iir/ChebyshevI.cpp
    iir/Cascade.cpp
    iir/Biquad.cpp
    Filters/ChebyshevDownsamplingFilter.cpp
    LsNumerics/ConvolutionReverbTest.cpp
    iir/PoleFilter.cpp
    WavReader.hpp WavReader.cpp
    WavWriter.hpp WavWriter.cpp
    LsNumerics/Denorms.cpp LsNumerics/Denorms.hpp

)

target_link_libraries(ConvolutionReverbTest PRIVATE samplerate)

if(PROFILER)
    target_link_libraries(ConvolutionReverbTest PRIVATE BalancedConvolution profiler)
    target_compile_definitions(ConvolutionReverbTest PRIVATE "WITHGPERFTOOLS")
else()
    target_link_libraries(ConvolutionReverbTest PRIVATE BalancedConvolution)
endif()

add_test(ConvolutionReverbTest ConvolutionReverbTest "--build")

add_executable(CombFilterTest
    CombFilterTest.cpp
    CombFilter2.cpp CombFilter2.h
    IDelay.h
    restrict.hpp
    LsNumerics/LsMath.cpp
)

add_test(CombFilterTest CombFilterTest)


add_executable(Ce2ChorusTest
    TestAssert.hpp

    Ce2ChorusTest.cpp
    Ce2Chorus.cpp Ce2Chorus.hpp
    Tf2Flanger.cpp Tf2Flanger.hpp
    Filters/LowPassFilter.cpp Filters/LowPassFilter.h
    Filters/ShelvingLowCutFilter2.cpp Filters/ShelvingLowCutFilter2.h
    Filters/HighPassFilter.cpp Filters/HighPassFilter.h
    Filters/AudioFilter2.cpp Filters/AudioFilter2.h
    Filters/AudioFilter.cpp Filters/AudioFilter.h

    LsNumerics/InterpolatingDelay.cpp LsNumerics/InterpolatingDelay.hpp
    LsNumerics/LsMath.hpp LsNumerics/LsMath.cpp
    Filters/ChebyshevDownsamplingFilter.cpp Filters/ChebyshevDownsamplingFilter.h
    iir/Biquad.cpp
    iir/Biquad.h
    iir/Cascade.h
    iir/Types.h
    iir/PoleFilter.cpp
    iir/Common.h
    iir/PoleFilter.h
    iir/Layout.h
    iir/MathSupplement.h
    iir/Cascade.cpp
    iir/ChebyshevII.h
    iir/ChebyshevI.cpp
    iir/ChebyshevI.h
    iir/ChebyshevII.cpp


)

add_test(Ce2ChorusTest Ce2ChorusTest)

add_executable(soLinkageTest
    soLinkageTest.cpp
)

target_link_libraries(soLinkageTest dl)



# check for missing linkages.
# add_executable(linkageTest 

#     linkageTest.cpp )

# target_link_libraries(linkageTest ToobAmp ${FLAC_LIBS})



add_executable(PitchDetectorTest
    TestAssert.hpp
    CommandLineParser.hpp
    LsNumerics/Fft.hpp
    LsNumerics/Fft.cpp
    LsNumerics/Window.hpp
    LsNumerics/PitchDetector.cpp LsNumerics/PitchDetector.hpp
    LsNumerics/IfPitchDetector.cpp LsNumerics/IfPitchDetector.hpp
    LsNumerics/PitchDetectorTest.cpp
    LsNumerics/LsMath.cpp LsNumerics/LsMath.hpp
    FlacReader.cpp FlacReader.hpp
    Mp3Reader.hpp Mp3Reader.cpp
    minimp3_impl.cpp

    WavGuid.cpp
)
target_link_libraries(PitchDetectorTest ${FLAC_LIBS})
add_test(PitchDetectorTest PitchDetectorTest)



add_test(LinkageTest linkageTest)




if(CMAKE_DEB_HOST_ARCH STREQUAL "arm64")

    add_library(ToobAmpArchShim SHARED
        lv2-shim.cpp
    )


    set_target_properties(ToobAmpArchShim PROPERTIES OUTPUT_NAME "ToobAmp")
    set_target_properties(ToobAmpArchShim PROPERTIES PREFIX "")
endif()


if(CMAKE_DEB_HOST_ARCH STREQUAL "amd64")

    add_library(ToobAmpArchShim SHARED
        lv2-shim-amd64.cpp
        X86ProcessorCheck.cpp X86ProcessorCheck.hpp
    )


    set_target_properties(ToobAmpArchShim PROPERTIES OUTPUT_NAME "ToobAmp")
    set_target_properties(ToobAmpArchShim PROPERTIES PREFIX "")
endif()




include(GNUInstallDirs)




if(CMAKE_DEB_HOST_ARCH STREQUAL "arm64")
    install(TARGETS ToobAmpArchShim
        LIBRARY DESTINATION /usr/lib/lv2/ToobAmp.lv2
        PERMISSIONS OWNER_READ OWNER_WRITE OWNER_EXECUTE GROUP_READ GROUP_EXECUTE WORLD_READ WORLD_EXECUTE
    )
    install(TARGETS ToobAmpArch
        LIBRARY DESTINATION /usr/lib/lv2/ToobAmp.lv2/bin
        PERMISSIONS OWNER_READ OWNER_WRITE OWNER_EXECUTE GROUP_READ GROUP_EXECUTE WORLD_READ WORLD_EXECUTE

    )
    if(TOOB_MULTI_ARCH_BUILD)
        install(FILES ${PROJECT_SOURCE_DIR}/build-a76/src/ToobAmp-a76.so
            DESTINATION /usr/lib/lv2/ToobAmp.lv2/bin
            PERMISSIONS OWNER_READ OWNER_WRITE OWNER_EXECUTE GROUP_READ GROUP_EXECUTE WORLD_READ WORLD_EXECUTE
        )
    endif()

else()
    install(TARGETS ToobAmpArchShim
        LIBRARY DESTINATION /usr/lib/lv2/ToobAmp.lv2
        PERMISSIONS OWNER_READ OWNER_WRITE OWNER_EXECUTE GROUP_READ GROUP_EXECUTE WORLD_READ WORLD_EXECUTE
    )
    install(TARGETS ToobAmpArch
        LIBRARY DESTINATION /usr/lib/lv2/ToobAmp.lv2/bin
        PERMISSIONS OWNER_READ OWNER_WRITE OWNER_EXECUTE GROUP_READ GROUP_EXECUTE WORLD_READ WORLD_EXECUTE

    )
    if(TOOB_MULTI_ARCH_BUILD)
        # Previously built with AVX optimizations. See build-march-x64.sh.
        install(FILES ${PROJECT_SOURCE_DIR}/build-avx/src/ToobAmp-x86-64-avx.so
            DESTINATION /usr/lib/lv2/ToobAmp.lv2/bin
            PERMISSIONS OWNER_READ OWNER_WRITE OWNER_EXECUTE GROUP_READ GROUP_EXECUTE WORLD_READ WORLD_EXECUTE
        )
    endif()
endif()

add_executable(VactrolTest

    VactrolTest.cpp
    LsNumerics/Vactrol.hpp
    VactrolDsp.hpp
)

add_executable(BufferPoolTest
    BufferPoolTest.cpp
    record_plugins/AudioFileBufferManager.cpp record_plugins/AudioFileBufferManager.hpp
)

add_test(BufferPoolTest BufferPoolTest)


set(TEST_SRC_DIR ${PROJECT_SOURCE_DIR}/Test)

add_library(TestHost
    ${TEST_SRC_DIR}/Lv2Api.cpp
    ${TEST_SRC_DIR}/MapFeature.h
    ${TEST_SRC_DIR}/MapFeature.cpp
    ${TEST_SRC_DIR}/InputControl.h
    ${TEST_SRC_DIR}/HostedLv2Plugin.h
    ${TEST_SRC_DIR}/HostedLv2Plugin.cpp
    ${TEST_SRC_DIR}/OutputControl.h
    ${TEST_SRC_DIR}/Lv2Exception.h
    ${TEST_SRC_DIR}/Lv2Host.h
    ${TEST_SRC_DIR}/Lv2Host.cpp
    ${TEST_SRC_DIR}/ScheduleFeature.h
    ${TEST_SRC_DIR}/ScheduleFeature.cpp
    ${TEST_SRC_DIR}/LogFeature.h
    ${TEST_SRC_DIR}/LogFeature.cpp
)

target_include_directories(TestHost PUBLIC
    ${TEST_SRC_DIR}
)


add_executable(NoiseGateTest
    NoiseGateTest.cpp
    ${CMAKE_CURRENT_BINARY_DIR}/ToobNoiseGateInfo.hpp
    ${PROJECT_SOURCE_DIR}/Test/Lv2Host.h ${PROJECT_SOURCE_DIR}/Test/Lv2Host.cpp
)

target_link_libraries(
    NoiseGateTest PRIVATE
    lv2_plugin
    lv2c lv2c_ui

    TestHost
)

target_include_directories(
    NoiseGateTest PRIVATE
    ${CMAKE_CURRENT_BINARY_DIR}
)

add_executable(PhaserTest
    PhaserTest.cpp
    LsNumerics/Fft.cpp
    LsNumerics/StagedFft.cpp
)

add_executable(GraphicEqTest
    HoltersGraphicEqTest.cpp
    LsNumerics/Denorms.cpp LsNumerics/Denorms.hpp
)

add_executable(FFMpegTest
    record_plugins/FfmpegTest.cpp
    record_plugins/FfmpegDecoderStream.cpp
    record_plugins/FfmpegDecoderStream.hpp
    json_variant.hpp json_variant.cpp
    LsNumerics/Denorms.cpp LsNumerics/Denorms.hpp
    json.hpp json.cpp
)


# add_executable(UiLinkageTest 

#     UiLinkageTest.cpp 
#     MapFeature.cpp MapFeature.h)

# target_link_libraries(UiLinkageTest ToobAmpUI)

# target_include_directories(
#     UiLinkageTest  PRIVATE
#     ${LV2C_INCLUDE_DIRS}
# )


# MOD GUIs (mod-ui / pi-Stomp). Copied into the built bundle as well as
# installed, so that deploying the build directory's ToobAmp.lv2 to a MOD host
# carries the HTML GUIs with it.
file(COPY ${CMAKE_CURRENT_SOURCE_DIR}/ToobAmp.lv2/modgui
     DESTINATION ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2)

# Copy all assets to resources file
install(DIRECTORY ${CMAKE_CURRENT_BINARY_DIR}/ToobAmp.lv2/ DESTINATION /usr/lib/lv2/ToobAmp.lv2)
install(DIRECTORY ${CMAKE_SOURCE_DIR}/src/ToobAmp.lv2/modgui/ DESTINATION /usr/lib/lv2/ToobAmp.lv2/modgui)
install(DIRECTORY ${CMAKE_SOURCE_DIR}/src/ToobAmp.lv2/ttl/ DESTINATION /usr/lib/lv2/ToobAmp.lv2)
install(DIRECTORY ${CMAKE_SOURCE_DIR}/impulseFiles/reverb/ DESTINATION /usr/lib/lv2/ToobAmp.lv2/impulseFiles/reverb)
install(DIRECTORY ${CMAKE_SOURCE_DIR}/impulseFiles/CabIR/ DESTINATION /usr/lib/lv2/ToobAmp.lv2/impulseFiles/CabIR)
install(DIRECTORY ${CMAKE_SOURCE_DIR}/src/ToobAmp.lv2/models/ DESTINATION /usr/lib/lv2/ToobAmp.lv2/models)
install(DIRECTORY ${CMAKE_SOURCE_DIR}/src/resources/ DESTINATION /usr/lib/lv2/ToobAmp.lv2/resources)
install(DIRECTORY ${PROJECT_SOURCE_DIR}/modules/lv2cairo/resources/ DESTINATION /usr/lib/lv2/ToobAmp.lv2/resources)
install(FILES ${PROJECT_SOURCE_DIR}/MPL-2.0.md DESTINATION /usr/lib/lv2/ToobAmp.lv2)


# Tests



add_executable(toobAmpTest
    test/main.cpp

    test/ToobCompressorTests.cpp
    test/DigitalCompressorTests.cpp
    Filters/AudioFilter2.cpp Filters/AudioFilter2.h
    Filters/AudioFilter3.cpp Filters/AudioFilter3.h
    Filters/LowPassFilter.cpp Filters/LowPassFilter.h
    Filters/HighPassFilter.cpp Filters/HighPassFilter.h
    Filters/ShelvingFilter.cpp Filters/ShelvingFilter.h
    Filters/AudioFilter.cpp Filters/AudioFilter.h
    WavWriter.cpp WavWriter.hpp
    WavConstants.cpp WavConstants.hpp
    WavGuid.cpp WavGuid.hpp

)

target_link_libraries(toobAmpTest PRIVATE Catch2::Catch2)

if(Catch2_VERSION_MAJOR EQUAL 2)
    message(STATUS, "Using Catch2 version 2")
    target_compile_definitions(toobAmpTest PRIVATE TOOB_AMP_CATCH2)
    
elseif(Catch2_VERSION_MAJOR EQUAL 3)
    message(STATUS, "Using Catch2 version 2")
    target_compile_definitions(toobAmpTest PRIVATE TOOB_AMP_CATCH3)
else()
    message(FATAL_ERROR "Unsupported Catch2 version: ${Catch2_VERSION}")
endif()
