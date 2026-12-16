import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { isInitialXCTestDisconnect } from './ios-transport.mjs';
import { runMaestroFlow } from './native-proof.mjs';

const device = '11111111-1111-1111-1111-111111111111';
const launch = 'Launch app "com.nyctron.kitchensink" with clear state';
const xml = content => `<testsuites><testsuite device="iPhone Duo - iOS 27.2 - ${device}" tests="1" failures="${content ? 1 : 0}">` +
  (content ? `<testcase status="ERROR"><failure>${content}</failure></testcase>` : '<testcase status="SUCCESS"/>') + '</testsuite></testsuites>';
const failure = { device, result: { status: 1 }, junit: xml('Unknown error'), debug: [
  'TestCommand.runShardSuite: [shard 1] Selected device ' + device + ' using port 58118 with execution plan',
  ...['Define variables','Apply configuration',launch].map(c => 'CliConsoleListener.onCommandStart: ' + c + ' RUNNING'),
  'XCTestDriverClient.transportCall: Transport unreachable while processing terminateApp, latching',
  'java.net.ConnectException: Failed to connect to /127.0.0.1:58118',
  'Caused by: java.net.ConnectException: Connection refused',
  'CommandFailed: Device became unreachable while processing terminateApp',
  'CliConsoleListener.onCommandFinished: ' + launch + ' FAILED',
].join('\n') };

test('requires the original simulator, matching XCTest port and pre-launch error', () => {
  assert.ok(isInitialXCTestDisconnect(failure));
  for (const patch of [{result:{status:1,error:new Error('timeout')}},{junit:xml('Assertion failed')},
    {debug:failure.debug.replace(':58118',':58119')},{debug:failure.debug.replace(device,'other')},
    {debug:failure.debug+'\nCliConsoleListener.onCommandStart: Assert visible RUNNING'},
    {debug:failure.debug.replace(' FAILED',' COMPLETED')},{debug:''}]) {
    assert.equal(isInitialXCTestDisconnect({...failure,...patch}),false);
  }
});

for (const success of [true,false]) test('restart XCTest once, require a full pass, preserve failure evidence: '+success, t => {
  const parent=mkdtempSync(join(tmpdir(),'tron-xctest-'));
  t.after(()=>rmSync(parent,{recursive:true,force:true}));
  const directory=join(parent,'direct');
  let calls=0;
  const spawn=(_,args)=>{
    calls++;
    assert.equal(args[args.indexOf('--device')+1],device);
    assert.ok(!args.includes('--no-reinstall-driver'));
    const ok=calls===2 && success;
    mkdirSync(join(directory,'debug'));
    writeFileSync(join(directory,'debug','maestro.log'),failure.debug);
    writeFileSync(join(directory,'report.xml'),ok?xml(''):failure.junit);
    return {status:ok?0:1};
  };
  const run=()=>runMaestroFlow({device,platform:'ios',directory,maestro:'fixture',source:'fixture',label:'ios/direct',spawn});
  if(success) assert.equal(run().executionTarget.udid,device);
  else assert.throws(run,/flow failed/);
  assert.equal(calls,2);
  assert.equal(readFileSync(directory+'-initial-xctest-disconnect/report.xml','utf8'),failure.junit);
});
