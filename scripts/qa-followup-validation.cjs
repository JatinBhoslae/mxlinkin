// QA: standalone deterministic tests for shared validation and the onboarding catalogues.
const ts = require('typescript');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
function load(file) {
  const input = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
  const code = ts.transpileModule(input, {compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  const mod = {exports:{}};
  new Function('exports','module',code)(mod.exports,mod);
  return mod.exports;
}
const v = load('lib/qa-validation.ts'), c = load('lib/profile-catalog.ts');
let count = 0;
function check(a,b){assert.deepEqual(a,b);count++;}
check(v.profileFieldErrors({contactPhone:'abc',birthday:'2000-01-01',website:'https://example.com'}),{contactPhone:'Choose a country code and enter a valid national phone number.'});
check(Object.keys(v.profileFieldErrors({contactPhone:'+91 9999999999',birthday:'2999-01-01',website:'https://example.com'})),['birthday']);
check(Object.keys(v.profileFieldErrors({contactPhone:'+1 555 123 4567',birthday:null,website:'test'})),['website']);
check(v.profileFieldErrors({contactPhone:'',birthday:null,website:''}),{});
check(Object.keys(v.profileFieldErrors({contactPhone:'abc',birthday:'2999-01-01',website:'javascript:alert(1)'})),['contactPhone','birthday','website']);
check(c.knownSkill('react'),'React');check(c.knownSkill('skbkdj'),undefined);check(c.knownLanguage('marathi'),'Marathi');
check(c.TOPICS.length>=60,true);check(new Set(c.TOPICS).size,c.TOPICS.length);check(c.STUDY_FIELDS.includes('Computer Engineering'),true);
check(v.validDateRange('2026-12-01','2026-01-01'),false);check(v.validDateRange('2026-01-01','2026-12-01'),true);check(v.validDateRange('2026-01-01','2026-01-01',true),false);
check(v.validFounded('2999'),false);check(v.validImageReference('https://share.google/example'),false);
// QA: round-three country lengths, URL format and rejection tests.
check(v.validPhone('+91 123456789'),false);
check(v.validPhone('+91 1234567890'),true);
check(v.validPhone('+91 0000000000'),false);
check(v.validPhone('+1 555 123 4567'),true);
check(v.validPhone('+1 555 123 456'),false);
check(v.validPhone('+91 abcdefghij'),false);
check(v.validPhone('1234567890'),false);
check(v.splitPhone('+91 1234567890'),{code:'91',national:'1234567890'});
check(v.validWebsite('www.google.co'),false);
check(v.validWebsite('https://www.google.co'),true);
check(v.validWebsite('https://example.com/path'),true);
check(v.validWebsite('https://example.c'),false);
check(v.validWebsite('https://user:pass@example.com'),false);
check(v.validWebsite('https://bad-.com'),false);
console.log(`${count} standalone QA assertions passed`);
