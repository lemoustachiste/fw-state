const gulp = require("gulp");
const del = require("del");
const ts = require("gulp-typescript");
const babel = require("gulp-babel");
const mocha = require("gulp-spawn-mocha");

const tsProject = ts.createProject("tsconfig.json", {
  typescript: require("typescript"),
});

const outputPath = "dist/";
const dtsFile = outputPath + "fw-state.d.ts";

// --- Test tasks ---
function testClean() {
  return del(["src/**/*.js", "test/**/*.js"]);
}

function runTest() {
  return gulp
    .src(["src/**/*.ts", "typings/**/*.d.ts", "test/**/*.ts"], { base: "." })
    .pipe(ts(tsProject))
    .pipe(
      babel({
        plugins: [["@babel/plugin-transform-modules-commonjs"]],
      })
    )
    .pipe(gulp.dest("."))
    .pipe(
      mocha({
        require: ["babel-polyfill"],
      })
    );
}

const test = gulp.series(runTest, testClean);

function testTdd() {
  return gulp.watch(["src/**/*.ts", "test/**/*.ts"], test);
}

// Exports
exports.clean = clean;
exports["build-dts"] = buildDts;
exports["dts-fix"] = dtsFix;
exports["build-common"] = buildCommon;
exports.build = build;
exports["test-clean"] = testClean;
exports["run-test"] = runTest;
exports.test = test;
exports["test-tdd"] = testTdd;
exports.default = build;
