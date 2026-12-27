/* لو الزائر شاف شاشة الافتتاح في نفس الجلسة، منعرضهاش تاني — من غير وميض. */
(function () {
  try {
    if (sessionStorage.getItem('dunaSplash') === '1') {
      var c = document.documentElement.className.replace(/\s*splash-on\b/g, '');
      document.documentElement.className = (c + ' no-splash').replace(/\s+/g, ' ').trim();
    }
  } catch (e) {}
})();
