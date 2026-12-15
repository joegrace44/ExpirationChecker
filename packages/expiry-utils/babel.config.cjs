// lets Jest run the library's ES module source
module.exports = {
  presets: [['@babel/preset-env', { targets: { node: 'current' } }]],
};
