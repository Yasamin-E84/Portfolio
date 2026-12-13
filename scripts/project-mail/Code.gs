const endpoint = 'https://yasamin-portfolio.pwvzvxulmp0yw4u-ov3ihdw92l2.workers.dev/api/project-mail';
function configure() {
  const props = PropertiesService.getScriptProperties();
  const key = props.getProperty('key') || Utilities.getUuid() + Utilities.getUuid();
  props.setProperty('key', key);
  console.log('Sender fingerprint ' + Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, key).map(b => ('0' + (b & 255).toString(16)).slice(-2)).join(''));
  if (!ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'deliver')) {
    ScriptApp.newTrigger('deliver').timeBased().everyMinutes(1).create();
  }
}
function deliver() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(500)) return;
  try {
    const props = PropertiesService.getScriptProperties();
    function post(payload) {
      const r = UrlFetchApp.fetch(endpoint, {method:'post', contentType:'application/json', payload: JSON.stringify(payload), headers:{Authorization:'Bearer '+props.getProperty('key')},followRedirects:false,muteHttpExceptions:true});
      if (r.getResponseCode() === 404) return {};
      if (r.getResponseCode() !== 200) throw Error('Queue unavailable '+r.getResponseCode());
      return JSON.parse(r.getContentText());
    }
    const done = props.getProperty('done');
    if (done) { post({done}); props.deleteProperty('done'); }
    for (let i=0; i<8 && MailApp.getRemainingDailyQuota()>0; i++) {
      const mail = post({});
      if (!mail.id) break;
      if (!/^[^\s,;@<>]+@[^\s,;@<>]+$/.test(mail.to)) throw Error('Invalid recipient');
      MailApp.sendEmail({to:mail.to,subject:mail.subject,body:mail.body,name:'Yasamin Soraghi',replyTo:'yasaminsoraghi@gmail.com'});
      props.setProperty('done',mail.id);
      post({done:mail.id});
      props.deleteProperty('done');
    }
  } finally { lock.releaseLock(); }
}
