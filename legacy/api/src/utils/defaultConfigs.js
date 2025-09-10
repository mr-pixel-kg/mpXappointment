exports.defaultConfigs = [
    { key: 'timeSpan', value: 30 },
    { key: 'workday', value: JSON.stringify({
            Monday: { startTime: "08:00", endTime: "17:00", disabled: false },
            Tuesday: { startTime: "08:00", endTime: "17:00", disabled: false },
            Wednesday: { startTime: "08:00", endTime: "17:00", disabled: false },
            Thursday: { startTime: "08:00", endTime: "17:00", disabled: false },
            Friday: { startTime: "08:00", endTime: "14:00", disabled: false },
            Saturday: { startTime: "08:00", endTime: "17:00", disabled: true },
            Sunday: { startTime: "08:00", endTime: "17:00", disabled: true }
        })
    },
    { key: 'lunchBreak', value: JSON.stringify({
            Monday: { startTime: "13:00", endTime: "14:00", disabled: false },
            Tuesday: { startTime: "13:00", endTime: "14:00", disabled: false },
            Wednesday: { startTime: "13:00", endTime: "14:00", disabled: false },
            Thursday: { startTime: "13:00", endTime: "14:00", disabled: false },
            Friday: { startTime: "14:00", endTime: "14:00", disabled: false },
            Saturday: { startTime: "13:00", endTime: "14:00", disabled: true },
            Sunday: { startTime: "13:00", endTime: "14:00", disabled: true }
        })
    },
    { key: 'weekendDisable', value: "true" },
    { key: 'meetingTypes', value: JSON.stringify([
            { name: "Zoom" },
            { name: "Microsoft Teams" },
            { name: "Telefon" },
        ])
    },
    { key: 'futureLimit', value: 30 },
    { key: 'futureMin', value: 1 },
    { key: 'durations', value: "[15,30,45,60]" }
];
