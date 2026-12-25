// Chrome със софтуерно рисуване, за да има 3D сцена и на машина без видеокарта. CHROME=път избира друг браузър.
const { chromium } = require('playwright');
const GL = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
exports.launch = ({ args = [] } = {}) =>
  chromium.launch({ executablePath: process.env.CHROME || undefined, args: [...args, ...GL] });
