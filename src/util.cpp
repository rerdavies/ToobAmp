/*
 * MIT License
 *
 * Copyright (c) 2023 Robin E. R. Davies
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy of
 * this software and associated documentation files (the "Software"), to deal in
 * the Software without restriction, including without limitation the rights to
 * use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies
 * of the Software, and to permit persons to whom the Software is furnished to do
 * so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */

#include "util.hpp"
#include <memory.h>
#include "ss.hpp"
#include <stdexcept>
#include <random>
#include <mutex>
#include <fstream>
#include <fcntl.h>
#include <sys/resource.h>
#include <unistd.h>
#include <algorithm>

using namespace toob;

#define USE_RTKIT 0

#if USE_RTKIT 
#include <dbus/dbus.h>
#include "rtkit.h"
#include <sys/time.h>
#include <sys/resource.h>
#endif
void toob::SetThreadName(const std::string &name)
{
    std::string threadName = "crvb_" + name;
    if (threadName.length() > 15)
    {
        threadName = threadName.substr(0, 15);
    }
    pthread_t pid = pthread_self();
    pthread_setname_np(pid, threadName.c_str());
}

int toob::SetThreadNice(int niceness)
{
    return nice(niceness);
}


int toob::SetRtThreadPriority(int schedPriority)
{
    int schedPolicy = SCHED_RR;
    int priorityMin = sched_get_priority_min(schedPolicy);
    int priorityMax = sched_get_priority_max(schedPolicy);
    // constexpr int USB_SERVICE_THREAD_PRIORITY = 5;
    if (schedPriority < priorityMin)
    {
        schedPriority = priorityMin;
    }
    if (schedPriority >= priorityMax)
    {
        throw std::logic_error(SS("Priority not allowed. Requested: " << schedPriority << "Max avilable: " << priorityMax << "."));
    }


    sched_param schedParam;
    memset(&schedParam, 0, sizeof(schedParam));
    schedParam.sched_priority = schedPriority;
    int rc = sched_setscheduler(0,schedPolicy | SCHED_RESET_ON_FORK,&schedParam);
    if (rc < 0)
    {
        throw std::logic_error(strerror(rc));
    }



#if !USE_RTKIT
    return 0;
#else
    {

    
    }
    // try using rtkit instead.

    DBusError dbusError;
    dbus_error_init(&dbusError);


    Finally fdbusError{[&dbusError] () mutable
            {
                dbus_error_free(&dbusError);
            }};

    DBusConnection *pConnection =  dbus_bus_get_private(DBUS_BUS_SYSTEM, &dbusError);
    if (pConnection == nullptr)
    {
        throw std::logic_error("Unable to set realtime priority.");
    }

    Finally f{[pConnection] 
                {
                    dbus_connection_close(pConnection);
                }};


    long long usMax = rtkit_get_rttime_usec_max(pConnection);
    if (usMax < 0)
    {
                throw std::logic_error("Unable to set realtime priority.");
    }

    struct rlimit rLimit;
    getrlimit(RLIMIT_RTTIME,&rLimit);
    rLimit.rlim_cur  = usMax;
    setrlimit(RLIMIT_RTTIME,&rLimit);


    int maxRtKitPriority = rtkit_get_max_realtime_priority(pConnection);
    if (maxRtKitPriority < 0)
    {
        throw std::logic_error(SS("rtkit_get_max_realtime_priority failed. (" << strerror(-maxRtKitPriority) << ")"));

    }

    int rc = rtkit_make_realtime(pConnection, 0, schedPriority);
    if (rc < 0)
    {
        throw std::logic_error(SS("RTKit set realtime priority failed. (" << strerror(-rc) << ")"));
    }
#endif

    return 0;
}

int toob::SetRegularThreadPriority(int threadPriority, int nice /*= 0*/)
{
    const int schedPolicy = SCHED_OTHER;
    const int priorityMin = sched_get_priority_min(schedPolicy);
    const int priorityMax = sched_get_priority_max(schedPolicy);
    if (priorityMin < 0 || priorityMax < 0)
    {
        throw std::logic_error(SS("Unable to get SCHED_OTHER priority range: " << strerror(errno)));
    }
    if (threadPriority < priorityMin || threadPriority > priorityMax)
    {
        throw std::logic_error(SS("Priority not allowed for SCHED_OTHER. Requested: " << threadPriority
                                  << ", allowed: " << priorityMin << "-" << priorityMax << "."));
    }

    threadPriority = std::clamp(threadPriority,priorityMin,priorityMax);

    

    sched_param schedParam{};
    schedParam.sched_priority = threadPriority;
    if (sched_setscheduler(0, schedPolicy, &schedParam) < 0)
    {
        throw std::logic_error(SS("Unable to set SCHED_OTHER policy: " << strerror(errno)));
    }
    int ret = setpriority(PRIO_PROCESS, 0, nice);
    if (ret < 0)
    {
        struct rlimit niceLimit;
        if (getrlimit(RLIMIT_NICE, &niceLimit) < 0)
        {
            throw std::logic_error(SS("Unable to get the thread nice limit: " << strerror(errno)));
        }

        int minimumNice = 20 - static_cast<int>(niceLimit.rlim_cur);
        minimumNice = std::clamp(minimumNice, -20, 19);
        int clampedNice = std::clamp(nice, minimumNice, 19);

        ret = setpriority(PRIO_PROCESS, 0, clampedNice);
        if (ret < 0)
        {
            throw std::logic_error(SS("Unable to set thread nice value: " << strerror(errno) << " RLIMIT_NICE = " << niceLimit.rlim_cur));
        }
    }

    return 0;

}


static std::random_device rd;
static std::mt19937 gen(rd());
static std::mutex randMutex;
static std::string fileCharacters = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
std::uniform_int_distribution<size_t> dis(0,fileCharacters.length());

inline char randomFileChar() {
    return fileCharacters[dis(gen)];
}

static bool atomic_create_file(const std::filesystem::path&filename)
{
    int fd = open(filename.c_str(), O_WRONLY | O_CREAT | O_EXCL, 0644);
    if (fd == -1) 
    {
        return false;
    }
    close(fd);
    return true;
}
std::filesystem::path toob::TemporaryFilename(const std::string &prefix, const std::string&extension) {
    std::lock_guard lock(randMutex);

    namespace fs = std::filesystem;


    for (size_t i = 0; i < 100; ++i)
    {
        std::stringstream ss;
        ss << prefix;
        for (size_t i = 0; i < 12; ++i)
        {
            ss << randomFileChar();
        }
        ss << extension;

        std::filesystem::path filename = std::filesystem::temp_directory_path() / ss.str();

        if (atomic_create_file(filename))
        {
            return filename;
        }
    }
    throw std::runtime_error(SS("Failed to create a temporary file in directory " << std::filesystem::temp_directory_path()));

    

}