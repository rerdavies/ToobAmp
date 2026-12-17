# ToobAmp LV2 Guitar Amp Plugins

### v1.4.88

The ToobAmp Project provides 28 high-quality LV2 audio plugins designed for use as guitar effects. The set of plugins provides a
no-nonsense, foundation set of effects pedals to get you started. The plugins are primarily designed for use
with the [PiPedal](https://github.com/rerdavies/pipedal) project; but they also provide native X11/Cairo
user-interfaces that allow them to be used with other LV2 plugin hosts and DAWs too.

- TooB Neural Amp Modeler (NAM models)

- TooB ML neural network amp modeler (ML models).

- TooB Cab IR (convolution-based cab impulse responses)

- TooB Convolution Reverb (mono and stereo)

- TooB Parameteric EQ (mono and stereo)

- TooB 3 Band EQ (mono and stereo)

- TooB Tone (mono and stereo)

- TooB Graphic EQ

- TooB Tone Stack (Fender, Marshall, and Baxandal tone stack)

- TooB Freeverb

- TooB Tremolo (mono and stereo)

- TooB Phaser

- TooB Delay,

- TooB CE-2 Chorus

- TooB BF-2 Flanger (mono and stereo)

- TooB Tuner

- TooB Noise Gate

- TooB 4Looper (4 channel looper)

- TooB One-Button Looper (for use with MIDI footswitches)

- TooB CabSim (lightweight cab modeler)

- TooB Input Stage (all-in-one noise gate, volume control, and EQ)

- Utility plugins (TooB Spectrum Analyzer, TooB Input Recorder, TooB Volume, TooB Mix).

Note that PiPedal always includes the latest ToobAmp plugins, so you should not install ToobAmp plugins on top of an existing PiPedal install.

https://github.com/user-attachments/assets/c9763757-cfd8-43ac-af1c-2c1140152e09

## Install ToobAmp

Do NOT install ToobAmp over an existing PiPedal install. PiPedal install packages include the latest and best versions of PiPedal plugins already.

ToobAmp has been tested with Raspberry Pi OS Bookworm, and with Ubuntu 22.04 and 24.04 on amd64/x64, and aarch64, but should be compatible
with other Debian-based Linux distributions. 

Downloads:

* [Rasberry PI OS 64-bit Bookworm or later (ARM 64)](https://github.com/rerdavies/ToobAmp/releases/download/v1.4.88/toobamp_1.4.88_arm64.deb)
* [Ubuntu 22.04 or later (ARM 64)](https://github.com/rerdavies/ToobAmp/releases/download/v1.4.88/toobamp_1.4.88_arm64.deb)
* [Ubuntu 22.04 or later (x64/amd64)](https://github.com/rerdavies/ToobAmp/releases/download/v1.4.88/toobamp_1.4.88_amd64.deb)

Download the appropriate package for your sytems. Run the following shell commands to install the packages:

    sudo apt update
    cd ~/Downloads
    sudo apt-get install  ./toobamp_1.4.88_arm64.deb   # adjust as appropropriate
    
Note that you MUST use `apt-get`, and NOT `apt` to install ToobAmp, becaue `apt` will not correctly install dependencies. You can safely ignore the permission warning
given by `apt-get`.

## Plugins

The ToobAmp package includes the following plugins.

*   **TooB Neural Amp Modeler**

    Guitar amp emulations based on Neural Net modeling. A port of Steven Atkinson's astounding [Neural Amp Modeler](https://github.com/sdatkinson/NeuralAmpModelerCore) to LV2.  

    Download model files from [ToneHunt.org](https://tonehunt.org), or (if you're feeling adventurous) [train your own models](https://github.com/sdatkinson/neural-amp-modeler).
    &nbsp;

    &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;![](docs/img/nam-sshot.png)

    &nbsp;

*   **TooB ML Amplifier**

    Artificial-Intelligence/Machine-Learning-based emulation of a number of different guitar amps and overdrive/distortion
    pedals based on Jatin Chowdhury's ML Amplifier library.

    &nbsp;

    &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;![Toob ML UI](docs/img/MlAmplifier.png)

    &nbsp;


*   **TooB Convolution Reverb**

    Simulates stereo reverb from pre-recorded stereo or Ambisonic b-format impulse response files. Mono and Stereo versions available.

    &nbsp;

    &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;![TooB Convolution Reverb UI](docs/img/crvb-sshot.png)

    &nbsp;


*   **TooB Freeverb**

    A particularly well-balanced reverb, based on the legendary Freeverb reverb algorithm. Flexible controls, low coloration, low CPU usage, great sound!

    &nbsp;

    &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;![TooB Freeverb UI](docs/img/freeverb-sshot.png)

    &nbsp;

*   **TooB Freeverb**

    A particularly well-balanced digital reverb, based on the famous Freeverb algorithm. Flexible controls, low coloration, low CPU usage.

    &nbsp;

    &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;![TooB Freeverb UI](docs/img/freeverb-sshot.png)

    &nbsp;

*   **TooB Parametric EQ**

    A flexible 5-band parametric EQ, with independent control of frequency, gain and Q for each band. Available in mono and stereo versions.

    &nbsp;

*   **TooB 3 Band EQ**

    A simple parametric 3-band

    &nbsp;

*   **TooB Tone**

    A simple one-knob tone control.

    &nbsp;

*   **TooB Graphic EQ**

    A seven band graphic EQ.

    &nbsp;

*   **TooB Tone Stack**

    Guitar amplifier tone stack. Select a Fender Bassman, Marshal JCM800, or Baxandall tone stack.

    &nbsp;

    &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;![](docs/img/ToneStack-sshot.png)

    &nbsp;

*   **TooB BF-2 Flanger**

    Simulates a Boss BF-2 flanger. Available in mono and stereo versions.

    &nbsp;

    &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;![TooB BF-2 Flanger UI](docs/img/bf-sshot.png)

    &nbsp;

*   **TooB CE-2 Chorus**

    A faithful digital replica of the Boss CE-2 chorus pedal.

    &nbsp;
    &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;![TooB CE-2 Chorus UI](docs/img/ce-sshot.png)

    &nbsp;

*   **TooB Cab IR**

    Convolution-based Cab IR simulator, generating cabinetfrequency responses from pre-recorded impulse files.


*  **TooB Noise Gate**

    A flexible Noise Gate, than provide both Noise Gate and
    Slow Gear effects.

*   **TooB Tuner**

    An stable, accurate guitar tuner.

    &nbsp;

    &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;![](docs/img/tuner-sshot.png)

    &nbsp;

*   **TooB Spectrum Analyzer**

    Live-signal spectrum analyzer.

    &nbsp;

    &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;![](docs/img/spectrum-sshot.png)

    &nbsp;


*   **TooB Input Stage**

    For initial conditioning of guitar input signals. Trim level, noise-gating, and an EQ section that
    provides low-pass, hi-pass and bright-boost filtering.

    &nbsp;


*   **TooB Cab Simulator**

    Rather than relying on expensive convolution effects, TooB CabSim provides an EQ section designed to
    allow easy emulation of guitar cabinet/microphone combinations.

    &nbsp;

*  **TooB Mix**

    Remix stereo channels. Independent level and pan position for
    left and right input channels.

*  **TooB Volume**

    A utility plugin to change volume levels of a signal.



## Building ToobAmp

ToobAmp currently builds for Raspberry Pi OS, and Ubuntu 21.x; but it should be easy to build on any Debian derived distro. Pull requests for builds on other platforms are welcome.

##### Prerequisites

Run the following commands to install prerequisites:

     sudo apt update
     sudo apt install -y build-essential cmake ninja-build git 
     sudo apt install -y lv2-dev libboost-iostreams-dev libflac++-dev zlib1g-dev libdbus-1-dev \
        libcairo2-dev libpango1.0-dev catch2 librsvg2-dev liblilv-dev  libxrandr-dev \
        libboost-iostreams-dev catch2 librsvg2-dev



Clone the repository to your local machine.

    cd ~/src  # or wherever you keep your projects
    git clone https://github.com/rerdavies/ToobAmp.git
  

Then, in the project directory, run:

     cd ~/src/ToobAmp
     git submodule update --init --recursive

If you are using Visual Studio Code, you will still need to perform the previous command after
cloning the project, since Visual Studio Code does not yet understand submodules.

##### Building

ToobAmp was built using Visual Studio Code, with CMake build files, so it's easier to configure and build
TooBAmp if you are using Visual Studio Code.

If you are using Visual Studio code, install the Microsoft CMake extension, and load the project directory. Visual Studio Code
will automaticalcly detect and configure the project. Build and configuration tools for the CMake project can be accessed on the Visual Studio Code status bar.

If you are not usings Visual Studio Code, the following shell scripts, found in the root of the project, can be used to configure, build and install the project:

    ./config.sh     #configure the CMake project
   
    ./build.sh   # build the project.
    
After a full build, run the following command to install ToobAmp:

    ./install.sh
	
To build the debian package, for debug or personal use, run

    ./makePackage

but see instructions below for building actual release packages, which require multi-step CMake builds.


See the Release Builds section below for information about building publishable package.

Please relocate components, and package information if you're going to permanently fork ToobAmp to ensure that
Debian packages don't conflict with each other.

If you are building the plugins for use with a host other than PiPedal, you should read this:

    https://rerdavies.github.io/pipedal/RTThreadPriority.html

#### CMake Build Options

ToobAmp provides a number of CMake build options that can be used to customize the build. The most important of these are:

- `TOOB_AMD_OPTIMIZATIONS`: Defaults to `AVX'. Values are:
    - `AVX512`: Build with AVX-512 optimizations. Not recommended. Yeilds degraded performance on a AMD processors, and many Intel processors as well.
    - `AVX`: Build with AVX optimizations. Provides major performance improvements for TooB Neural Amp Modeler, and other plugins, on machines with AVX support.
    - `SSE42`: Build with SSE4.2 optimizations enabled. Not recommended. Does not provide significant performance improvements over `DEFAULT`.
    - `DEFAULT`: Build with default x86-64 optimizations. Provides compatibility with all x86-64 machines, but does not provide the performance benefits of AVX optimizations.

- `TOOB_AARCH_OPTIMIZATIONS`: Defaults to `A72`. Values are:
    - `A72`: Build with optimizations for ARM A72 processors. Provides major performance improvements for TooB Neural Amp Modeler, and other plugins, on machines with ARM A72 processors (Raspberry Pi 4).
    - `A76`: Build with optimizations for ARM A76 processors. Provides major performance improvements for TooB Neural Amp Modeler, and other plugins, on machines with ARM A76 processors (Raspberry Pi 5).
    - `DEFAULT`: Build with default ARM64 optimizations. Provides compatibility with all ARM64 machines, but does not provide the performance benefits of A72 or A76 optimizations. 


- `TOOBAMP_PERMISSIVE_COMPILE`: Defaults to `OFF`. When set to `OFF`, all compiler warnings are treated as errors (GCC -Werror option). This is recommended for development builds. If you are building for unofficial platforms or compilers, you may need to turn this ON in order to allow builds to succeed.

- `TOOB_BUILD_UI`: Defaults to `ON`. When set to `ON`, builds native X11/Cairo UI plugin. When set to OFF, TooB Amp is built with only default LV2 user interface. Disabling UI builds, significantly improves compile times during development. 

- `TOOB_MULTI_ARCH_BUILD`: Defaults to `OFF`. When set to `ON`, builds and packages provide runtime dual-version optimized versions of TooB dynamic library. Use of this option is complicated. Just use the build-march.sh and build-march-x64.sh scripts described below to make dual-binary packages. 


#### Release Builds

The ARM64 Release build of ToobAmp contain binaries that are optimized for either ARM A72 (Raspberry Pi 4), or ARM A76 (Raspberry Pi 5). The 
release build procedure builds both binaries, and the correct .so is loaded at runtime. CMake does not support building for multiple platforms from a single build. To build the full ARM64 release package, run 

    ./build-march-aarch64.sh

The AMD64 Release build of ToobAmp contain binaries that are optimized for either x86_64_v3 (Processors with AVX support), and x864_64_v1 (all x86_64 processors). The x64 procedure builds both binaries, and the correct .so is loaded at runtime. CMake does not support building for multiple platforms from a single build. To build the full x86_64/AMD64 release package, run 

    ./build-march-x64.sh

Note that both scripts run clean builds, so they will take a while to complete; and both scripts leave the state of the CMake build directory in a state that is not suitable for development builds. You should run `./config.sh` (or Ctrl+Shift+P/"CMake: delete cache and reconfigure", from Visual Studio Code) after running either of the release build scripts to get back to a state where you can do development builds. 

# Releases Notes

### v1.4.88
- New TooB OTA Compressor plugin. Emulation of classic Dynacomp and Ross compressors.
- New TooB Digital Compressor plugin. A general-purpose digital compressor.
- Fix TooB Play/Record plugins not working on Ubuntu 26.04
- Fix build issues on Ubuntu 26.04
- Package install issues on Ubuntu 26.04, Raspberry Pi OS Trixie

### v1.4.87
- New TooB OTA Compressor plugin. Emulation of classic Dynacomp and Ross compressors.
- New TooB Digital Compressor plugin. A general-purpose digital compressor.
- Fix TooB Play/Record plugins not working on Ubuntu 26.04
- Fix build issues on Ubuntu 26.04

### v1.3.86
- Toob File Player: Prevent audio xruns when loading files.
- Toob Convolution  Reverb (mono): Fix no direct signal when bypassed with tails disabled.

### v1.3.85
- Eliminate underruns when playing back audio files (TooB Player, TooB Loopers)
- Neural Amp Modeler: Rename Slim control to Quality control.
- Add EMT 140 Plate Reverb file.

### v1.3.83

- TooB Warmer: Overdrive plugin that provides a warm slow-breakup overdrive effect. Great for adding additional warmth to clean amp models, and acoustic guitar signals. See the plugin Info dialog for more details on how to use this plugin.
- TooB Spectrum Analyzer: A new Range control, better DFT-windowing to reduce spectral leakage, better rendering of the spectrum results in PiPedal. 

### v1.3.82

- TooB Multi-Tap Delay: Fix crash in mono plugin; fix Bypass not working; de-zip bypass.

### v1.3.81

Added TooB Multi-Tap Delay plugin.


- Toob Cab IR: Revert normalization of IR files to previous behavior (power normalization), which prevents breaking changes for IR files whose contents have been normalized to 0dBFS peak.


### v1.3.80

Bug fix: 

- Toob Cab IR: Revert normalization of IR files to previous behavior (power normalization), which prevents breaking changes for IR files whose contents have been normalized to 0dBFS peak.

### v1.3.79

Minor fixes and tweaks

- Consistently shortened MOD plugin names (the "short" name of the plugin. e.g. "Chorus" instead of "Toob CE-2").
- Update TooB NAM info dialog for NAM A2 models.
- TooB NAM noise gate is now entirely before the model. 
- Removed stray debug messages.
- Decreased the minimum value of TooB Parametric EQ's  high cut filter to 1Khz, to allow common EQ shaping trick for high-gain amp models.

### v1.3.78

New in this release

- TooB Neural Amp Modeler:  supports NAM A2 models.

- AVX Optimizations for x86-64 machines, providing major performance improvements for TooB Neural Amp Modeler, and other plugins.

- New TooB Tone plugin: a simple one-knob tone control.

Bug Fixes

- TooB Cab IR does not normalize IR files. 


### v1.2.77
- Fixes for ALSA crashes when using TooB Cab IR, or TooB Convolution Reverb with buffer sizes smaller than 64 samples.
- Minor layout adjustments for Native UI layouts.
- Preliminary support for Neural Amp Modeler A2 models (alpha state, pending final general release of upstream NAM A2 models).

### v1.2.76
- Fixes for X11-Wayland Native UI. 
- TooB Tone parameter tweaks.


### v1.2.75
- Added TooB Tone plugin -- a simple one-knob tone control.

### v1.2.73
- Added TooB 3 Band EQ (Stereo)
- Added TooB Parametric EQ (Stereo)
- TooB Convolution Reverbs: Default mix is Direct: 0dB, Reverb: -12dB
- TooB Convolution Reverbs: new Start Offset control
- Bug fix: Toob 3 Band Eq has no effect.

### v1.2.72
- Increase TooB Delay maximum delay to 3s.
- Add phase controls to TooB Mix.

### v1.2.71

- New Toob Tremolo plugin. Provides normal and harmonic tremolo effects, in mono and stereo. Harmonic tremolo is a type of tremolo that applies tremolo to the high- and low-frequency components of the input signal using separate LFOs of opposite phase. This emulates the harmonic tremolo effect found on Bandmaster and many other vintage and modern Fender amps. Harmonic tremolo is considered smoother than normal tremolo, and provides an intersting artificat that sounds pleasantly like a very light phaser effect. Make a point of trying the stereo version, which is particularly lush and pretty.

### v1.2.70

Minor fixes:

- TooB Neural Amp Modeler: Support threaded 48-sample buffers. 

- TooB Cab IR: set default IR mix levels to 0dB. 


### v1.2.69

New in this release:

- TooB Neural Amp Modeler: input calibration.
- TooB Convolution Reverb: Predelay, Stretch and Decay controls allow adjustments of impulse/response characteristics.
- TooB Convolution Reverb, Freeverb: New "Tails" control, which allows reverb tails to continue after bypassing the effect.
- TooB Parametric EQ: New plugin providing a 4-band parametric EQ.
- TooB 3 Band EQ: New plugin providing a simple 3-band EQ.
- TooB CE-2 Chorus, TooB BF-2 Flanger: TooB  Phaser: New "Wet/Dry" controls.


### v1.1.67

Fix for stalling problems in TooB Neural AmpModeler.

### v1.1.66

New in this release:

- TooB Neural Amp Modeler: New "Threaded" control, which allows NAM to use multiple CPU cores for processing.
- Dynamically load a76-optimized plugin code when running on a Raspberry 5. Provides major performance improvements for TooB Neural Amp Modeler, and other plugins.

### v1.1.64

New in this release:
- Fixes a minor memory leak.

### v1.1.63

New in this release:
- New Toob Player plugin, allows you to play audio files.
- Added a Gain control to TooB Tonestack
- Update TooB Neural Amp Modeler help text to replace tonehunt.org references with tone3000.com.
- Various edits and improvements to tooltip text, which are now prominently displayed in the PiPedal web interface.


### v1.1.62
New in this release:

- TooB Phaser
- TooB Graphics Equalizer

### v1.1.61
New in this release:

- Added TooB Noise Gate plugin.
- Added TooB Mix plugin.
- Added TooB Volume plugin.

### v1.1.60
Bug fixes:
- Improvements to TooB Tuner stability and accuracy.
- TooB Tuner: Correct pitch detection of notes above Bb4

### v1.1.59
- NEW TooB 4Looper, TooB One-Button Looper and TooB Record Input plugins.  
- Fixes for Reaper UI compatibility.




