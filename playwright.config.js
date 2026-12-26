module.exports = {
  testDir: './tests',
  use: {launchOptions: process.env.LOCAL_EDGE ? {channel:'msedge'} : {}},
  projects: [ {name:'desktop'}, {name:'mobile',use:{viewport:{width:390,height:844}}} ]
}
