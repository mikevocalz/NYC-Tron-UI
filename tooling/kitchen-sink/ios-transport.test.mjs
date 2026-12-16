import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { isInitialXCTestDisconnect, isXCTestBootstrapCrash } from './ios-transport.mjs';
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

// A reduced copy of the three independent logs from the stalled runner.
// The build directory links the selected simulator to Xcode's own failure.
const timeout = 'iOS driver not ready in time, consider increasing timeout by configuring MAESTRO_DRIVER_STARTUP_TIMEOUT env variable';
const startupOutput = timeout + '\n\nThe stack trace was:\nxcuitest.installer.LocalXCTestInstaller$IOSDriverTimeoutException: ' + timeout +
  '\n\tat maestro.cli.session.MaestroSessionManager.createIOS(MaestroSessionManager.kt:446)\n';
const runner = [
  'IDESchemeActionDeviceRecord: versionAndBuild = 27.2 (24B91016s), error = invalidDigitCount(91016).',
  '/tmp/maestro_xcodebuild/Logs/Test/Test-maestro-driver-ios-result.xcresult',
  'Testing failed:',
  '\tmaestro-driver-iosUITests-Runner (50657) encountered an error (Early unexpected exit, operation never finished bootstrapping - no restart will be attempted. ' +
    '(Underlying Error: The test runner crashed while preparing to run tests: maestro-driver-iosUITests-Runner at -[XCTWaiter(StallHandling) handleStalledWait:]))',
  '', '** TEST EXECUTE FAILED **',
].join('\n');
const startup = flow => ({ device, flow, result: {status: 1}, maestroLog: startupOutput + '\nExit code: 1\n', runner, debug: [
  'MAESTRO.logSystemInfo: Maestro Version: 2.12.1',
  'TestCommand.runShardSuite: [shard 1] Selected device ' + device + ' using port 60392 with execution plan ExecutionPlan(flowsToRun=[' + flow + '], sequence=FlowSequence(flows=[]))',
  '[xcodebuild, test-without-building, -xctestrun, driver.xctestrun, -destination, id=' + device + ', -derivedDataPath, /tmp/maestro_xcodebuild] with {TEST_RUNNER_PORT=60392}',
  'LocalXCTestInstaller.xcTestDriverStatusCheck: [Start] Perform XCUITest driver status check on ' + device,
  'LocalXCTestInstaller.xcTestDriverStatusCheck: [Failed] Perform XCUITest driver status check on ' + device + ', exception: java.net.ConnectException: Failed to connect to /127.0.0.1:60392',
].join('\n') });

test('the runner must crash during bootstrap with no successful status checks or app commands', () => {
  const observed = startup('/tmp/root/flow.yaml');
  const {debug, maestroLog} = observed;
  assert.ok(isXCTestBootstrapCrash(observed));
  for (const patch of [
    {result:{status:1,error:new Error('harness timeout')}}, {result:{status:1,signal:'SIGTERM'}}, {result:{status:0}},
    {maestroLog:timeout}, {maestroLog:maestroLog.replace('createIOS','runFlow')}, {maestroLog:maestroLog + 'Assertion failed'},
    {debug:debug.replace(device,'other')}, {debug:debug.replace('id='+device,'id=other')}, {flow:'/tmp/direct/flow.yaml'},
    {debug:debug.replace('PORT=60392','PORT=60393')}, {debug:debug.replace('127.0.0.1:60392','127.0.0.1:60000')},
    {debug:debug.replace('[Failed]','[Done]')}, {debug:debug+'\nCliConsoleListener.onCommandStart: '+launch+' RUNNING'},
    {runner:''}, {runner:runner.replace('maestro_xcodebuild','oldBuild')}, {runner:runner.replace('27.2','26.5')},
    {runner:runner.replace('handleStalledWait','someOtherCrash')}, {runner:'Running tests...\n'+runner},
  ]) assert.equal(isXCTestBootstrapCrash({...observed,...patch}),false);
});

for (const outcome of ['pass','failed again','wrong target','existing report','commands.json','image.png']) {
  test('pre-session XCTest recovery on the original simulator: '+outcome,t=>{
    const parent=mkdtempSync(join(tmpdir(),'tron-bootstrap-'));
    t.after(()=>rmSync(parent,{recursive:true,force:true}));
    const directory=join(parent,'root');
    const extra=['existing report','commands.json','image.png'].includes(outcome);
    let calls=0;
    const spawn=(_,args)=>{
      calls++;
      assert.equal(args[args.indexOf('--device')+1],device);
      assert.ok(!args.includes('--no-reinstall-driver'));
      assert.equal(readFileSync(args.at(-1),'utf8'),'same flow');
      if(calls===2&&outcome!=='failed again'){
        writeFileSync(join(directory,'report.xml'),outcome==='pass'?xml(''):xml('').replace(device,'another'));
        return {status:0};
      }
      mkdirSync(join(directory,'debug'));
      mkdirSync(join(directory,'artifacts'));
      writeFileSync(join(directory,'debug','maestro.log'),startup(args.at(-1)).debug);
      writeFileSync(join(directory,'artifacts','xctest_runner_0000-00-00_000000.log'),runner);
      if(extra)writeFileSync(join(directory,outcome==='existing report'?'report.xml':outcome),'');
      return {status:1,stdout:startupOutput};
    };
    const run=()=>runMaestroFlow({device,platform:'ios',directory,maestro:'fixture',source:'same flow',label:'ios/root',spawn});
    if(outcome==='pass') assert.equal(run().executionTarget.udid,device);
    else assert.throws(run,outcome==='wrong target'?/differs from the exact/:/flow failed/);
    assert.equal(calls,extra?1:2);
    if(extra)return;
    const receipt=JSON.parse(readFileSync(directory+'-ios-transport.json','utf8'));
    assert.equal(receipt.device,device);
    assert.equal(receipt.reason,'xctest-runner-crashed-before-session');
    assert.equal(receipt.initial.length,4);
    for(const item of receipt.initial){
      assert.ok(item.path.startsWith('root-initial-xctest-bootstrap-failure'));
      assert.equal(createHash('sha256').update(readFileSync(join(parent,item.path))).digest('hex'),item.sha256);
    }
  });
}
