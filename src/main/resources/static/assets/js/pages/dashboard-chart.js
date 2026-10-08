function observeChartResize(chartElement, chart) {
    if (chartElement._echartsResizeObserver) {
        chartElement._echartsResizeObserver.disconnect();
    }

    chartElement._echartsResizeObserver = new ResizeObserver((entries) => {
        const width = Math.floor(entries[0]?.contentRect.width ?? chartElement.clientWidth);
        if (width > 0) {
            chart.resize({ width });
        }
    });
    chartElement._echartsResizeObserver.observe(chartElement.parentElement || chartElement);
}

function drawSocChart() {
    const chartElement = document.getElementById('dashboardSocChart');

    if (!chartElement || typeof echarts === 'undefined') {
        return;
    }

    const existingChart = echarts.getInstanceByDom(chartElement);
    if (existingChart) {
        existingChart.dispose();
    }

    const chart = echarts.init(chartElement, null, { renderer: 'canvas' });
    chart.setOption({
        animationDuration: 450,
        animationEasing: 'cubicOut',
        series: [{
            type: 'pie',
            radius: ['68%', '88%'],
            center: ['50%', '50%'],
            silent: true,
            label: { show: false },
            itemStyle: { borderWidth: 0 },
            data: [
                { value: 72, name: chartElement.dataset.chartCurrentSoc || '현재 SOC', itemStyle: { color: '#346FB2' } },
                { value: 28, name: chartElement.dataset.chartRemaining || '잔여 용량', itemStyle: { color: '#DBEAFE' } }
            ]
        }]
    });

    observeChartResize(chartElement, chart);
}

window.initializeGenerationChart = () => {
    const chartElement = document.getElementById('generationChart');

    if (!chartElement || typeof echarts === 'undefined') {
        return;
    }

    const existingChart = echarts.getInstanceByDom(chartElement);
    if (existingChart) {
        existingChart.dispose();
    }

    const chart = echarts.init(chartElement, null, { renderer: 'canvas' });
    const timeLabels = ['06:00', '07:00', '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00'];

    chart.setOption({
        animationDuration: 550,
        animationEasing: 'cubicOut',
        aria: {
            enabled: true,
            description: chartElement.getAttribute('aria-label')
        },
        color: ['#346FB2', '#39A96B', '#A8B3C2'],
        grid: {
            top: 42,
            right: 18,
            bottom: 28,
            left: 44
        },
        legend: {
            top: 0,
            right: 0,
            itemWidth: 10,
            itemHeight: 10,
            itemGap: 16,
            textStyle: {
                color: '#64748B',
                fontSize: 12,
                fontWeight: 600
            }
        },
        tooltip: {
            trigger: 'axis',
            backgroundColor: 'rgba(15, 23, 42, 0.94)',
            borderWidth: 0,
            padding: [10, 12],
            textStyle: {
                color: '#F8FAFC',
                fontSize: 12
            },
            valueFormatter: (value) => value == null ? '-' : value.toFixed(2) + ' MW'
        },
        xAxis: {
            type: 'category',
            boundaryGap: false,
            data: timeLabels,
            axisLine: {
                lineStyle: { color: '#CBD5E1' }
            },
            axisTick: { show: false },
            axisLabel: {
                color: '#94A3B8',
                fontSize: 11,
                interval: 1
            }
        },
        yAxis: {
            type: 'value',
            min: 0,
            max: 4,
            interval: 1,
            name: 'MW',
            nameTextStyle: {
                color: '#94A3B8',
                fontSize: 11,
                padding: [0, 0, 0, -24]
            },
            axisLabel: {
                color: '#94A3B8',
                fontSize: 11,
                formatter: '{value}'
            },
            splitLine: {
                lineStyle: {
                    color: '#E2E8F0',
                    type: 'dashed'
                }
            }
        },
        series: [
            {
                name: chartElement.dataset.chartActual || '실시간',
                type: 'line',
                data: [0, 0.05, 0.42, 1.08, 1.96, 2.92, 3.74, 3.21, null, null, null, null, null, null, null],
                smooth: 0.35,
                showSymbol: false,
                lineStyle: {
                    width: 3,
                    color: '#346FB2'
                },
                itemStyle: { color: '#346FB2' },
                areaStyle: {
                    color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                        { offset: 0, color: 'rgba(52, 111, 178, 0.24)' },
                        { offset: 1, color: 'rgba(52, 111, 178, 0.02)' }
                    ])
                },
                markPoint: {
                    symbol: 'circle',
                    symbolSize: 10,
                    itemStyle: {
                        color: '#346FB2',
                        borderColor: '#FFFFFF',
                        borderWidth: 3
                    },
                    label: { show: false },
                    data: [{ coord: ['13:00', 3.21] }]
                }
            },
            {
                name: chartElement.dataset.chartForecast || '예상',
                type: 'line',
                data: [0, 0.06, 0.45, 1.18, 2.08, 3.08, 3.89, 3.47, 2.65, 1.62, 0.72, 0.2, 0.02, 0, 0],
                smooth: 0.35,
                showSymbol: false,
                lineStyle: {
                    width: 2,
                    type: 'dashed',
                    color: '#39A96B'
                },
                itemStyle: { color: '#39A96B' }
            },
            {
                name: chartElement.dataset.chartYesterday || '어제',
                type: 'line',
                data: [0, 0.04, 0.38, 1.0, 1.86, 2.8, 3.62, 3.1, 2.46, 1.4, 0.6, 0.14, 0.01, 0, 0],
                smooth: 0.35,
                showSymbol: false,
                lineStyle: {
                    width: 2,
                    type: 'dashed',
                    color: '#A8B3C2'
                },
                itemStyle: { color: '#A8B3C2' }
            }
        ]
    });

    observeChartResize(chartElement, chart);
    drawSocChart();
};

document.addEventListener('DOMContentLoaded', window.initializeGenerationChart);
