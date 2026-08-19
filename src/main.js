const obj = { '.a': 'red' };
let out = '';
Object.keys(obj).forEach(key => {
  const value = obj[key];
  if (typeof value === 'object') {
  } else {
    function appendStyle(cssKey, cssValue) {
      out += cssKey;
    }
    appendStyle(key, value);
  }
});
document.body.innerText = 'RESULT:' + out;
