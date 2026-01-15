const os = require('os');

/**
 * CPU Monitoring Service
 * Monitors CPU usage and triggers server restart at threshold
 */

class CPUMonitor {
    constructor(threshold = 70, checkInterval = 5000) {
        this.threshold = threshold;
        this.checkInterval = checkInterval;
        this.monitoring = false;
        this.intervalId = null;
    }

    /**
     * Calculate CPU usage percentage
     * Returns a Promise that resolves after the measurement period
     */
    async getCPUUsage() {
        return new Promise((resolve) => {
            const startMeasure = this.cpuAverage();

            setTimeout(() => {
                const endMeasure = this.cpuAverage();
                const idleDifference = endMeasure.idle - startMeasure.idle;
                const totalDifference = endMeasure.total - startMeasure.total;
                const percentageCPU = 100 - ~~(100 * idleDifference / totalDifference);

                resolve(percentageCPU);
            }, 1000); // Measure over 1 second
        });
    }

    /**
     * Get average CPU idle and total time
     */
    cpuAverage() {
        const cpus = os.cpus();
        let totalIdle = 0;
        let totalTick = 0;

        for (let cpu of cpus) {
            for (let type in cpu.times) {
                totalTick += cpu.times[type];
            }
            totalIdle += cpu.times.idle;
        }

        return {
            idle: totalIdle / cpus.length,
            total: totalTick / cpus.length
        };
    }

    /**
     * Start monitoring CPU
     */
    start() {
        if (this.monitoring) {
            console.log('⚠️  CPU monitoring is already running');
            return;
        }

        this.monitoring = true;
        console.log(`🔍 CPU monitoring started (Threshold: ${this.threshold}%, Interval: ${this.checkInterval}ms)`);

        this.intervalId = setInterval(async () => {
            try {
                const cpuUsage = await this.getCPUUsage();
                const timestamp = new Date().toLocaleTimeString();

                // Log current CPU usage
                if (cpuUsage > 50) {
                    console.log(`⚡ [${timestamp}] CPU Usage: ${cpuUsage}%`);
                }

                // Check if threshold exceeded
                if (cpuUsage >= this.threshold) {
                    console.log(`🚨 [${timestamp}] CPU USAGE CRITICAL: ${cpuUsage}%`);
                    console.log(`🔄 Restarting server due to high CPU usage...`);

                    this.stop();

                    // If using PM2, it will automatically restart the process
                    // Exit with code 1 to signal abnormal termination
                    process.exit(1);
                }

            } catch (error) {
                console.error('❌ Error monitoring CPU:', error);
            }
        }, this.checkInterval);
    }

    /**
     * Stop monitoring CPU
     */
    stop() {
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = null;
            this.monitoring = false;
            console.log('🛑 CPU monitoring stopped');
        }
    }

    /**
     * Get current system info
     */
    getSystemInfo() {
        return {
            platform: os.platform(),
            arch: os.arch(),
            totalMemory: `${(os.totalmem() / 1024 / 1024 / 1024).toFixed(2)} GB`,
            freeMemory: `${(os.freemem() / 1024 / 1024 / 1024).toFixed(2)} GB`,
            cpuCores: os.cpus().length,
            uptime: `${(os.uptime() / 60 / 60).toFixed(2)} hours`
        };
    }
}

module.exports = CPUMonitor;
