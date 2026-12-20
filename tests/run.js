// Runs the unit tests without a browser: node tests/run.js
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const store = new Map();
const context = vm.createContext({
    console, TextEncoder, crypto: globalThis.crypto,
    localStorage: {
        getItem: key => (store.has(key) ? store.get(key) : null),
        setItem: (key, value) => store.set(key, String(value)),
        removeItem: key => store.delete(key)
    }
});

const files = ['data/mock-data.js', 'js/utils.js', 'js/storage.js', 'js/validator.js', 'js/auth.js', 'js/users.js', 'js/courses.js',
    'js/attendance.js', 'js/gradeCalculator.js', 'js/assessments.js', 'js/notifications.js', 'tests/tests.js'];
files.forEach(file => vm.runInContext(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), context, { filename: file }));

vm.runInContext('runTests()', context).then(results => {
    let last = '';
    results.forEach(({ requirement, name, error }) => {
        if (requirement !== last) console.log(`\n${requirement}`);
        last = requirement;
        console.log(`  ${error ? 'FAIL' : 'pass'}  ${name}${error ? `\n        ${error}` : ''}`);
    });
    const failed = results.filter(r => r.error).length;
    console.log(`\n${results.length - failed} of ${results.length} tests passed`);
    process.exitCode = failed ? 1 : 0;
});
