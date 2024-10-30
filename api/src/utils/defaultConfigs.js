exports.defaultConfigs = [
    { key: 'timeSpan', value: 30 },
    { key: 'workday', value: JSON.stringify({
            Monday: "8:00-17:00",
            Tuesday: "8:00-17:00",
            Wednesday: "8:00-17:00",
            Thursday: "8:00-17:00",
            Friday: "8:00-15:00",
            Saturday: "closed",
            Sunday: "closed"
        })},
    { key: 'lunchBreak', value: JSON.stringify({
            Monday: "12:00-12:30",
            Tuesday: "12:00-12:30",
            Wednesday: "12:00-12:30",
            Thursday: "12:00-12:30",
            Friday: "12:00-13:00",
            Saturday: "closed",
            Sunday: "closed"
        })},
    { key: 'weekendDisable', value: "true" },
    { key: 'futureLimit', value: 30 },
    { key: 'futureMin', value: 1 },
    { key: 'durations', value: "[15,30,45,60]" },
];
