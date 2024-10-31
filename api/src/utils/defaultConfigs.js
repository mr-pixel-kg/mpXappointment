exports.defaultConfigs = [
    { key: 'timeSpan', value: 30 },
    { key: 'workday', value: JSON.stringify({
            Monday: { startTime: "08:00", endTime: "17:00", disabled: false },
            Tuesday: { startTime: "08:00", endTime: "17:00", disabled: false },
            Wednesday: { startTime: "08:00", endTime: "17:00", disabled: false },
            Thursday: { startTime: "08:00", endTime: "17:00", disabled: false },
            Friday: { startTime: "08:00", endTime: "15:00", disabled: false },
            Saturday: { startTime: "closed", endTime: "closed", disabled: true },
            Sunday: { startTime: "closed", endTime: "closed", disabled: true }
        })
    },
    { key: 'lunchBreak', value: JSON.stringify({
            Monday: { startTime: "12:00", endTime: "12:30", disabled: false },
            Tuesday: { startTime: "12:00", endTime: "12:30", disabled: false },
            Wednesday: { startTime: "12:00", endTime: "12:30", disabled: false },
            Thursday: { startTime: "12:00", endTime: "12:30", disabled: false },
            Friday: { startTime: "12:00", endTime: "13:00", disabled: false },
            Saturday: { startTime: "closed", endTime: "closed", disabled: true },
            Sunday: { startTime: "closed", endTime: "closed", disabled: true }
        })
    },
    { key: 'weekendDisable', value: "true" },
    { key: 'futureLimit', value: 30 },
    { key: 'futureMin', value: 1 },
    { key: 'durations', value: "[15,30,45,60]" }
];
