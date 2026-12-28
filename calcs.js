/* ============================================================
   حاسبات المشغل — calcs.js
   سبع حاسبات تشغيل بسيطة. كل الحساب جوه الصفحة، ومفيش أي
   حفظ أو إرسال لأرقام الزائر. من غير أي صوت.
   ============================================================ */
(function () {
  'use strict';
  var pick = document.getElementById('c-pick');
  var grid = document.getElementById('c-grid');
  if (!pick || !grid || window.__dunaCalcs) return;
  window.__dunaCalcs = true;
  var $ = function (s, r) { return (r || document).querySelector(s); };

  function fmt(n, d) {
    if (!isFinite(n)) return '—';
    var r = (d == null) ? (Math.abs(n) >= 100 ? Math.round(n) : Math.round(n * 10) / 10) : Number(n.toFixed(d));
    return String(r);
  }
  function tone(t) { return t === 'good' ? 'is-good' : t === 'warn' ? 'is-warn' : 'is-bad'; }
  function band(x, bands) {
    for (var i = 0; i < bands.length; i++) {
      if (bands[i].max === null || x <= bands[i].max) return bands[i];
    }
    return bands[bands.length - 1];
  }

  /* ---------------- تعريف الكروت ---------------- */
  var CARDS = [
    {
      id: 'sv30',
      short: 'SV30',
      icon: '<path d="M9 3h6"/><path d="M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3"/>',
      title: 'احسب SV30',
      ask: 'ادخل قيمة SV30 اللي قستها من الحوض',
      fields: [
        { k: 'sv30', label: 'ادخل SV30 بالمليلتر لكل لتر', ph: 'مثال 300', req: true },
        { k: 'mlss', label: 'ادخل MLSS بالمجم لكل لتر لو عاوزه يحسب SVI معاها', ph: 'مثال 3000' }
      ],
      btn: 'احسب SV30',
      note: 'عينة مخلوطة وقت التهوية، مخبار 1000 ملليلتر، 30 دقيقة من غير هز، واقرأ حجم الحمأة',
      run: function (v) {
        var st = band(v.sv30, [
          { max: 199.99, tone: 'warn', label: 'حجم حمأة منخفض', advice: 'راجع MLSS وسحب الحمأة الزائدة وأمونيا وBOD المخرج، ولو المعالجة ضعيفة قلل سحب الحمأة بالتدريج', robot: 'الحمأة قليلة.. راجع السحب' },
          { max: 400, tone: 'good', label: 'طبيعي', advice: 'احسب SVI ولو من 80 إلى 120 كمل نفس التشغيل وسجل الرقم', robot: 'تمام كده، كمل' },
          { max: 600, tone: 'warn', label: 'حجم حمأة مرتفع', advice: 'راجع MLSS وSVI وDO وسحب الحمأة وعمرها وزود زمن الترسيب مؤقتاً', robot: 'الترسيب محتاج متابعة' },
          { max: null, tone: 'bad', label: 'خطر خروج حمأة', advice: 'بلغ مسؤول التشغيل وقلل الحمل أو وزعه وطول الترسيب وراجع انتفاخ الحمأة وDO ومتسحبش بسرعة عالية', robot: 'خطر.. بلغ المسؤول' }
        ]);
        var extra = [], warn = '';
        if (v.mlss > 0) {
          var svi = v.sv30 * 1000 / v.mlss;
          extra.push({ label: 'SVI', value: fmt(svi), unit: '', note: svi > 150 ? 'انتفاخ حمأة، ارفع DO وراجع الحمل والمغذيات وعمر الحمأة وبلغ مسؤول التشغيل' : '' });
        }
        if (v.sv30 > 1000) warn = 'راجع الرقم، SV30 بيتقاس في مخبار 1000 ملليلتر';
        return { value: fmt(v.sv30), unit: 'مل/لتر', state: st, extra: extra, warn: warn };
      }
    },
    {
      id: 'svi',
      short: 'SVI',
      icon: '<path d="M12 3s6 6.5 6 10a6 6 0 0 1-12 0c0-3.5 6-10 6-10z"/>',
      title: 'احسب SVI',
      ask: 'ادخل SV30 وMLSS عشان تعرف الحمأة بتترسب كويس ولا منتفخة',
      fields: [
        { k: 'sv30', label: 'ادخل SV30 بالمليلتر لكل لتر', ph: 'مثال 300', req: true },
        { k: 'mlss', label: 'ادخل MLSS بالمجم لكل لتر', ph: 'مثال 3000', req: true }
      ],
      btn: 'احسب SVI',
      run: function (v) {
        var svi = v.sv30 * 1000 / v.mlss;
        var st = band(svi, [
          { max: 79.99, tone: 'warn', label: 'حمأة ثقيلة', advice: 'راجع MLSS وتابع الخارج والأمونيا', robot: 'الحمأة تقيلة شوية' },
          { max: 120, tone: 'good', label: 'ترسيب جيد', advice: 'كمل نفس التشغيل وسحب الحمأة وسجل الرقم', robot: 'ترسيب ممتاز' },
          { max: 150, tone: 'warn', label: 'ترسيب ضعيف', advice: 'راجع DO وسحب الحمأة ومتزودش الحمل وتابع SV30 كل دورة', robot: 'خلي بالك من الترسيب' },
          { max: null, tone: 'bad', label: 'انتفاخ حمأة', advice: 'ارفع DO وقلل الحمل ووزعه وراجع عمر الحمأة والمغذيات وزود الترسيب وبلغ مسؤول التشغيل', robot: 'انتفاخ.. تدخل سريع' }
        ]);
        return { value: fmt(svi), unit: '', state: st };
      }
    },
    {
      id: 'fm',
      short: 'F/M',
      icon: '<path d="M4 18a8 8 0 1 1 16 0"/><path d="M12 18l4-5"/>',
      title: 'احسب F/M',
      ask: 'ادخل أرقام الحمل والحوض عشان تعرف الأكل على قد البكتيريا ولا زيادة',
      fields: [
        { k: 'bod', label: 'ادخل BOD الداخل بالمجم لكل لتر', ph: 'مثال 250', req: true },
        { k: 'q', label: 'ادخل التصرف Q بالمتر المكعب في اليوم', ph: 'مثال 1000', req: true },
        { k: 'mlvss', label: 'ادخل MLVSS بالمجم لكل لتر', ph: 'مثال 2500', req: true },
        { k: 'vol', label: 'ادخل حجم الحوض بالمتر المكعب', ph: 'مثال 1000', req: true }
      ],
      btn: 'احسب F/M',
      run: function (v) {
        var fm = (v.bod * v.q) / (v.mlvss * v.vol);
        var st = band(fm, [
          { max: 0.0499, tone: 'warn', label: 'حمل منخفض وحمأة قديمة', advice: 'زود سحب الحمأة بالتدريج وراقب الرغوة البنية', robot: 'الحمل واطي.. الحمأة بتقدم' },
          { max: 0.15, tone: 'good', label: 'طبيعي', advice: 'حافظ على نفس السحب والحمل وتابع DO والأمونيا', robot: 'توازن حلو' },
          { max: 0.3, tone: 'warn', label: 'حمل مرتفع', advice: 'تأكد إن DO مش بيقع وقلل سحب الحمأة وتابع الترسيب', robot: 'الحمل زايد شوية' },
          { max: null, tone: 'bad', label: 'حمل عال جداً', advice: 'وزع الحمل وطول التفاعل والتهوية وقلل سحب الحمأة وبلغ مسؤول التشغيل', robot: 'حمل عالي.. وزع' }
        ]);
        return { value: fmt(fm, 3), unit: '', state: st };
      }
    },
    {
      id: 'bod',
      short: 'BOD',
      icon: '<path d="M8 3h8"/><path d="M9 3v5l-4 8a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-4-8V3"/><path d="M6.5 15h11"/>',
      title: 'احسب BOD',
      ask: 'ادخل BOD المدخل والمخرج، وهنقولك المدخل عالي تعمل ايه والمخرج عالي تعمل ايه',
      fields: [
        { k: 'inp', label: 'ادخل BOD المدخل بالمجم لكل لتر', ph: 'مثال 300', req: true },
        { k: 'out', label: 'ادخل BOD المخرج بالمجم لكل لتر', ph: 'مثال 25', req: true }
      ],
      btn: 'احسب BOD',
      note: 'الأرقام إرشادية، قارن المخرج بالحد المطلوب في محطتك',
      run: function (v) {
        var si = band(v.inp, [
          { max: 149.99, tone: 'good', label: 'خفيف', advice: 'كمل عادي وراقب جوع الحمأة لو استمر واطي' },
          { max: 350, tone: 'good', label: 'طبيعي', advice: 'كمل عادي وتابع DO' },
          { max: 500, tone: 'warn', label: 'عالي', advice: 'وزع الحمل على باقي أحواض SBR وطول التفاعل والتهوية وتابع DO وقلل سحب الحمأة وراجع مصدر الحمل' },
          { max: null, tone: 'bad', label: 'حمل صدمة', advice: 'بلغ مسؤول التشغيل وخفف أو وزع التصرف وطول التفاعل وراقب DO وSV30 ومتسحبش حمأة زائدة' }
        ]);
        var so = band(v.out, [
          { max: 30, tone: 'good', label: 'جيد', advice: 'حافظ على نفس التشغيل وسجل النتيجة' },
          { max: 50, tone: 'warn', label: 'مرتفع', advice: 'راجع DO وMLSS وزمن التفاعل والترسيب واعمل تحليل تأكيدي' },
          { max: null, tone: 'bad', label: 'عالي', advice: 'راجع DO والبلاورات والديفيوزرات وMLSS وعمر الحمأة وpH والحرارة والمادة المثبطة وبلغ مسؤول التشغيل لو استمر' }
        ]);
        var eff = (v.inp - v.out) / v.inp * 100;
        return {
          boxes: [
            { title: 'حالة BOD المدخل', value: fmt(v.inp), unit: 'مجم/لتر', state: si },
            { title: 'حالة BOD المخرج', value: fmt(v.out), unit: 'مجم/لتر', state: so }
          ],
          extra: [{ label: 'كفاءة الإزالة', value: fmt(eff) + '%', unit: '' }],
          warn: v.out > v.inp ? 'راجع العينات والأرقام، غالباً خطأ عينة أو تحليل أو خروج حمأة مع المياه' : '',
          robot: v.out <= 30 ? 'المخرج تمام' : 'المخرج محتاج مراجعة'
        };
      }
    },
    {
      id: 'cod',
      short: 'COD',
      icon: '<path d="M3 12h4l2-6 3 12 2-6h5"/>',
      title: 'احسب COD',
      ask: 'ادخل COD المدخل والمخرج، وهنقولك المدخل عالي تعمل ايه والمخرج عالي تعمل ايه',
      fields: [
        { k: 'inp', label: 'ادخل COD المدخل بالمجم لكل لتر', ph: 'مثال 600', req: true },
        { k: 'out', label: 'ادخل COD المخرج بالمجم لكل لتر', ph: 'مثال 70', req: true },
        { k: 'bod', label: 'ادخل BOD المدخل بالمجم لكل لتر لو عاوز نسبة BOD إلى COD', ph: 'مثال 300' }
      ],
      btn: 'احسب COD',
      note: 'الأرقام إرشادية، قارن المخرج بالحد المطلوب في محطتك',
      run: function (v) {
        var si = band(v.inp, [
          { max: 299.99, tone: 'good', label: 'خفيف', advice: 'كمل عادي وتابع DO' },
          { max: 700, tone: 'good', label: 'طبيعي', advice: 'كمل عادي وتابع DO' },
          { max: 1000, tone: 'warn', label: 'عالي', advice: 'دور على مصدر الحمل ووزع التصرف وطول التفاعل والتهوية وتابع DO وقلل سحب الحمأة' },
          { max: null, tone: 'bad', label: 'حمل صدمة واحتمال صناعي', advice: 'بلغ مسؤول التشغيل والمعمل وخفف أو وزع الحمل وراجع نسبة BOD إلى COD' }
        ]);
        var so = band(v.out, [
          { max: 80, tone: 'good', label: 'جيد', advice: 'حافظ على نفس التشغيل وسجل النتيجة' },
          { max: 120, tone: 'warn', label: 'مرتفع', advice: 'راجع الترسيب والسحب وDO وMLSS واعمل تحليل تأكيدي' },
          { max: null, tone: 'bad', label: 'عالي', advice: 'راجع الترسيب والسحب الأول لأن خروج حمأة يرفع COD المخرج، بعدها DO وMLSS وعمر الحمأة وزمن التفاعل ومصدر الداخل وتداخل الكلوريد مع المعمل وبلغ مسؤول التشغيل لو استمر' }
        ]);
        var eff = (v.inp - v.out) / v.inp * 100;
        var extra = [{ label: 'كفاءة الإزالة', value: fmt(eff) + '%', unit: '' }];
        var ratioNote = '';
        if (v.bod > 0) {
          var r = v.bod / v.inp;
          var rs = r > 0.5
            ? { tone: 'good', label: 'تحلل سهل', advice: 'ركز على التهوية والحمل وعمر الحمأة' }
            : (r >= 0.3
              ? { tone: 'warn', label: 'تحلل متوسط', advice: 'ادي زمن تفاعل كافي وتابع المخرج' }
              : { tone: 'bad', label: 'تحلل صعب أو مثبط', advice: 'بلغ مسؤول التشغيل والمعمل ودور على مصدر صناعي' });
          extra.push({ label: 'نسبة BOD إلى COD', value: fmt(r, 2), unit: '', state: rs });
        }
        return {
          boxes: [
            { title: 'حالة COD المدخل', value: fmt(v.inp), unit: 'مجم/لتر', state: si },
            { title: 'حالة COD المخرج', value: fmt(v.out), unit: 'مجم/لتر', state: so }
          ],
          extra: extra,
          warn: v.out > v.inp ? 'راجع العينات والأرقام، غالباً خطأ عينة أو تحليل أو خروج حمأة مع المياه' : '',
          robot: v.out <= 80 ? 'المخرج تمام' : 'راجع الترسيب الأول'
        };
      }
    },
    {
      id: 'srt',
      short: 'عمر الحمأة',
      icon: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
      title: 'احسب عمر الحمأة SRT',
      ask: 'ادخل أرقام الحوض وسحب الحمأة عشان تعرف عمر الحمأة مناسب للنترجة ولا لا',
      fields: [
        { k: 'mlss', label: 'ادخل MLSS بالمجم لكل لتر', ph: 'مثال 3000', req: true },
        { k: 'vol', label: 'ادخل حجم الحوض بالمتر المكعب', ph: 'مثال 1000', req: true },
        { k: 'was', label: 'ادخل الحمأة الزائدة المسحوبة بالمتر المكعب في اليوم', ph: 'مثال 50', req: true },
        { k: 'wasc', label: 'ادخل تركيز الحمأة المسحوبة بالمجم لكل لتر', ph: 'مثال 6000', req: true }
      ],
      btn: 'احسب عمر الحمأة',
      run: function (v) {
        var srt = (v.mlss * v.vol) / (v.was * v.wasc);
        var st = band(srt, [
          { max: 4.99, tone: 'bad', label: 'عمر قصير', advice: 'قلل سحب الحمأة فوراً، بكتيريا النترجة ممكن تتغسل والأمونيا تعلى', robot: 'خطر.. السحب كبير' },
          { max: 9, tone: 'warn', label: 'قصير نسبياً', advice: 'راقب أمونيا الخارج ولو عالية قلل السحب بالتدريج', robot: 'العمر قصير شوية' },
          { max: 25, tone: 'good', label: 'مناسب للنترجة في SBR', advice: 'حافظ على السحب وتابع MLSS والرغوة', robot: 'عمر مثالي' },
          { max: 30, tone: 'warn', label: 'طويل نسبياً', advice: 'راقب الرغوة وSVI', robot: 'خلي بالك من الرغوة' },
          { max: null, tone: 'warn', label: 'حمأة قديمة', advice: 'زود سحب الحمأة بالتدريج وراقب الرغوة البنية وSVI', robot: 'الحمأة بتقدم' }
        ]);
        return { value: fmt(srt), unit: 'يوم', state: st };
      }
    },
    {
      id: 'cl2',
      short: 'جرعة الكلور',
      icon: '<path d="M12 3s6 6.5 6 10a6 6 0 0 1-12 0c0-3.5 6-10 6-10z"/><path d="M12 9v6M9 12h6"/>',
      title: 'احسب جرعة الكلور',
      ask: 'ادخل التصرف والجرعة والكلور المتبقي عشان تعرف محتاج كلور قد ايه وتزود ولا تقلل',
      fields: [
        { k: 'q', label: 'ادخل التصرف بالمتر المكعب في الساعة', ph: 'مثال 500', req: true },
        { k: 'dose', label: 'ادخل الجرعة المطلوبة بالمجم لكل لتر', ph: 'مثال 5', req: true },
        { k: 'meas', label: 'ادخل الكلور المتبقي المقاس بالمجم لكل لتر', ph: 'مثال 0.5', req: true },
        { k: 'target', label: 'ادخل الكلور المتبقي المطلوب بالمجم لكل لتر', ph: 'مثال 0.5', req: true }
      ],
      btn: 'احسب جرعة الكلور',
      run: function (v) {
        var kgh = v.q * v.dose / 1000;
        var kgd = kgh * 24;
        var diff = v.meas - v.target;
        var st;
        if (Math.abs(diff) <= 0.05) {
          st = { tone: 'good', label: 'مطابق للمطلوب', advice: 'حافظ على الجرعة وتابع مع تغير التصرف', robot: 'الجرعة مظبوطة' };
        } else if (diff < 0) {
          st = { tone: 'warn', label: 'أقل من المطلوب', advice: 'راجع طلب الكلور وجودة الخارج والأمونيا وزود الجرعة بالتدريج مع إعادة القياس', robot: 'الكلور قليل.. زود بالتدريج' };
        } else {
          st = { tone: 'warn', label: 'أعلى من المطلوب', advice: 'قلل الجرعة بالتدريج وراجع معايرة جهاز القياس', robot: 'الكلور زايد.. قلل بالتدريج' };
        }
        return {
          value: fmt(kgh, 2), unit: 'كجم/ساعة', state: st,
          extra: [{ label: 'في اليوم', value: fmt(kgd, 1) + ' كجم/يوم', unit: '' }]
        };
      }
    }

    ,{
      id: 'mlvss',
      short: 'نسبة MLVSS',
      icon: '<path d="M4 20h16"/><path d="M7 20V9"/><path d="M12 20V5"/><path d="M17 20v-7"/>',
      title: 'احسب نسبة MLVSS من MLSS',
      ask: 'ادخل MLSS و MLVSS عشان تعرف نسبة الكتلة العضوية في الحمأة',
      fields: [
        { k: 'mlss', label: 'ادخل MLSS بالمجم لكل لتر', ph: 'مثال 3000', req: true },
        { k: 'mlvss', label: 'ادخل MLVSS بالمجم لكل لتر', ph: 'مثال 2400', req: true }
      ],
      btn: 'احسب نسبة MLVSS',
      run: function (v) {
        var r = v.mlvss / v.mlss * 100;
        var st = band(r, [
          { max: 64.99, tone: 'warn', label: 'أقل من 65%', advice: 'مواد غير عضوية ورمال متراكمة، راجع المصافي وإزالة الرمال وزود سحب الحمأة بالتدريج' },
          { max: 85, tone: 'good', label: 'من 65 إلى 85% — طبيعي', advice: 'كتلة عضوية نشطة كويسة كمل نفس التشغيل' },
          { max: null, tone: 'warn', label: 'أعلى من 85%', advice: 'عضوي عالي جداً، راجع الحمل وعمر الحمأة والترسيب' }
        ]);
        return { value: fmt(r), unit: '%', state: st,
          warn: v.mlvss > v.mlss ? 'راجع الأرقام، MLVSS مش المفروض يكون أعلى من MLSS' : '' };
      }
    },
    {
      id: 'mlssreq',
      short: 'MLSS المطلوب',
      icon: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>',
      title: 'احسب MLSS المطلوب من F/M',
      ask: 'ادخل BOD والتصرف وحجم الحوض وF/M المستهدف، ونطلعلك MLVSS المطلوب',
      fields: [
        { k: 'bod', label: 'ادخل BOD الداخل بالمجم لكل لتر', ph: 'مثال 250', req: true },
        { k: 'q', label: 'ادخل التصرف بالمتر المكعب في اليوم', ph: 'مثال 1000', req: true },
        { k: 'vol', label: 'ادخل حجم الحوض بالمتر المكعب', ph: 'مثال 1000', req: true },
        { k: 'fm', label: 'ادخل F/M المستهدف', ph: 'مثال 0.1', req: true }
      ],
      btn: 'احسب MLVSS المطلوب',
      run: function (v) {
        var req = (v.bod * v.q) / (v.fm * v.vol);
        return { value: fmt(req), unit: 'مجم/لتر',
          advice: 'قارن النتيجة بـ MLVSS الحالي، لو الحالي أقل قلل سحب الحمأة، ولو أعلى زود السحب بالتدريج' };
      }
    },
    {
      id: 'was',
      short: 'سحب الحمأة WAS',
      icon: '<path d="M12 4v12"/><path d="M7 11l5 5 5-5"/><path d="M5 20h14"/>',
      title: 'احسب كمية الحمأة الزائدة WAS',
      ask: 'ادخل MLSS وحجم الحوض وعمر الحمأة المستهدف وتركيز الحمأة المسحوبة',
      fields: [
        { k: 'mlss', label: 'ادخل MLSS بالمجم لكل لتر', ph: 'مثال 3000', req: true },
        { k: 'vol', label: 'ادخل حجم الحوض بالمتر المكعب', ph: 'مثال 1000', req: true },
        { k: 'srt', label: 'ادخل عمر الحمأة المستهدف بالأيام', ph: 'مثال 10', req: true },
        { k: 'conc', label: 'ادخل تركيز الحمأة المسحوبة بالمجم لكل لتر', ph: 'مثال 8000', req: true }
      ],
      btn: 'احسب سحب الحمأة',
      run: function (v) {
        var q = (v.mlss * v.vol) / (v.srt * v.conc);
        return { value: fmt(q, 2), unit: 'متر مكعب/يوم',
          advice: 'اسحب الكمية دي موزعة على الدورات مش مرة واحدة، وراقب MLSS والأمونيا' };
      }
    },
    {
      id: 'hrt',
      short: 'HRT',
      icon: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2"/><path d="M9 2h6"/>',
      title: 'احسب زمن المكوث الهيدروليكي HRT',
      ask: 'ادخل حجم الحوض والتصرف، ونحسبلك زمن المكوث بالساعات',
      fields: [
        { k: 'vol', label: 'ادخل حجم الحوض بالمتر المكعب', ph: 'مثال 1000', req: true },
        { k: 'q', label: 'ادخل التصرف بالمتر المكعب في اليوم', ph: 'مثال 1000', req: true }
      ],
      btn: 'احسب HRT',
      run: function (v) {
        var h = v.vol / v.q * 24;
        return { value: fmt(h, 1), unit: 'ساعة',
          advice: 'لو الزمن قل جداً عن المعتاد في محطتك الحمل الهيدروليكي عالي، وزع التصرف على باقي الأحواض وراجع زمن الدورة' };
      }
    },
    {
      id: 'nh3',
      short: 'إزالة الأمونيا',
      icon: '<path d="M12 3s6 6.5 6 10a6 6 0 0 1-12 0c0-3.5 6-10 6-10z"/><path d="M9.5 13h5"/>',
      title: 'احسب كفاءة إزالة الأمونيا',
      ask: 'ادخل أمونيا المدخل والمخرج، وهنقولك النترجة ماشية ازاي',
      fields: [
        { k: 'inp', label: 'ادخل أمونيا المدخل بالمجم لكل لتر', ph: 'مثال 40', req: true },
        { k: 'out', label: 'ادخل أمونيا المخرج بالمجم لكل لتر', ph: 'مثال 5', req: true }
      ],
      btn: 'احسب إزالة الأمونيا',
      run: function (v) {
        var eff = (v.inp - v.out) / v.inp * 100;
        var st = band(eff, [
          { max: 69.99, tone: 'bad', label: 'أقل من 70% — نترجة ضعيفة', advice: 'قلل سحب الحمأة وارفع DO وراجع القلوية وpH وبلغ مسؤول التشغيل' },
          { max: 90, tone: 'warn', label: 'من 70 إلى 90% — نترجة ضعيفة نسبياً', advice: 'راجع DO وعمر الحمأة وpH والقلوية والحرارة' },
          { max: null, tone: 'good', label: 'أعلى من 90% — نترجة ممتازة', advice: 'حافظ على عمر الحمأة وDO والقلوية' }
        ]);
        var so = band(v.out, [
          { max: 5, tone: 'good', label: '5 أو أقل — مطابق', advice: '' },
          { max: 10, tone: 'warn', label: 'من 5 إلى 10 — مرتفع شوية', advice: 'راجع نفس الأسباب' },
          { max: null, tone: 'bad', label: 'أعلى من 10 — مرتفع', advice: 'راجع نفس الأسباب' }
        ]);
        return {
          value: fmt(eff), unit: '%', state: st,
          extra: [{ label: 'حالة الأمونيا في المخرج', value: fmt(v.out) + ' مجم/لتر', unit: '', state: so }],
          warn: v.out > v.inp ? 'راجع الأرقام، المخرج مش المفروض يكون أعلى من المدخل' : ''
        };
      }
    },
    {
      id: 'tss',
      short: 'إزالة TSS',
      icon: '<path d="M3 5h18l-7 8v6l-4 2v-8z"/>',
      title: 'احسب كفاءة إزالة TSS',
      ask: 'ادخل TSS المدخل والمخرج، ونشوف الترسيب والسحب شغالين كويس ولا لأ',
      fields: [
        { k: 'inp', label: 'ادخل TSS المدخل بالمجم لكل لتر', ph: 'مثال 250', req: true },
        { k: 'out', label: 'ادخل TSS المخرج بالمجم لكل لتر', ph: 'مثال 25', req: true }
      ],
      btn: 'احسب إزالة TSS',
      run: function (v) {
        var eff = (v.inp - v.out) / v.inp * 100;
        var so = band(v.out, [
          { max: 30, tone: 'good', label: '30 أو أقل — ترسيب كويس', advice: 'ترسيب وسحب كويسين حافظ عليهم' },
          { max: 50, tone: 'warn', label: 'من 31 إلى 50 — مرتفع', advice: 'راجع زمن الترسيب وسرعة السحب وSV30' },
          { max: null, tone: 'bad', label: 'أعلى من 50 — عالي', advice: 'حمأة بتخرج مع المياه، طول الترسيب وقلل سرعة السحب وراجع انتفاخ الحمأة' }
        ]);
        return {
          value: fmt(eff), unit: '%',
          extra: [{ label: 'حالة TSS في المخرج', value: fmt(v.out) + ' مجم/لتر', unit: '', state: so }],
          advice: so.advice,
          warn: v.out > v.inp ? 'راجع الأرقام، المخرج مش المفروض يكون أعلى من المدخل' : ''
        };
      }
    },
    {
      id: 'cycles',
      short: 'عدد الدورات',
      icon: '<path d="M20 12a8 8 0 1 1-3-6.2"/><path d="M20 4v5h-5"/>',
      title: 'احسب عدد دورات SBR في اليوم',
      ask: 'ادخل زمن الدورة الكاملة بالساعات، ونحسبلك عدد الدورات في اليوم',
      fields: [
        { k: 'cycle', label: 'ادخل زمن الدورة الكاملة بالساعات', ph: 'مثال 6', req: true }
      ],
      btn: 'احسب عدد الدورات',
      run: function (v) {
        var n = 24 / v.cycle;
        return { value: fmt(n, 1), unit: 'دورة/يوم',
          advice: 'لو قللت زمن الدورة عشان تزود التصرف متضحيش بزمن التفاعل والترسيب' };
      }
    },
    {
      id: 'flow',
      short: 'تصرف المحطة',
      icon: '<path d="M3 8c3 0 3 2 6 2s3-2 6-2 3 2 6 2"/><path d="M3 15c3 0 3 2 6 2s3-2 6-2 3 2 6 2"/>',
      title: 'احسب تصرف المحطة من دورات SBR',
      ask: 'ادخل حجم السحب في الدورة وعدد الأحواض الشغالة وعدد الدورات لكل حوض',
      fields: [
        { k: 'vol', label: 'ادخل حجم السحب في الدورة بالمتر المكعب', ph: 'مثال 500', req: true },
        { k: 'basins', label: 'ادخل عدد الأحواض الشغالة', ph: 'مثال 2', req: true },
        { k: 'cycles', label: 'ادخل عدد الدورات في اليوم لكل حوض', ph: 'مثال 4', req: true }
      ],
      btn: 'احسب تصرف المحطة',
      run: function (v) {
        var q = v.vol * v.basins * v.cycles;
        return { value: fmt(q), unit: 'متر مكعب/يوم',
          advice: 'قارن النتيجة بالتصرف الداخل الفعلي، الفرق الكبير معناه أحواض هتتملي أو دورات مش مكفية' };
      }
    }
    ,{
      id: 'oil',
      short: 'الزيوت والشحوم',
      icon: '<path d="M12 3s6 6.5 6 10a6 6 0 0 1-12 0c0-3.5 6-10 6-10z"/><path d="M9.4 13.6a2.6 2.6 0 0 0 2.6 2.6"/>',
      title: 'حاسبة الزيوت والشحوم Oil and Grease',
      ask: 'ادخل التصرف وزيوت المدخل، ولو معاك زيوت المخرج كمان هتحسب كفاءة الإزالة',
      fields: [
        { k: 'q', label: 'ادخل تصرف المحطة أو الحوض بالمتر المكعب في اليوم', ph: 'مثال 2000' },
        { k: 'inlet', label: 'ادخل زيوت وشحوم المدخل بالمجم لكل لتر', ph: 'مثال 80' },
        { k: 'outlet', label: 'ادخل زيوت وشحوم المخرج بالمجم لكل لتر (اختياري)', ph: 'مثال 15' }
      ],
      btn: 'احسب الزيوت والشحوم',
      note: 'عينة الزيوت والشحوم تتاخد في إزازة زجاج، ومتتاخدش من وش المياه بس عشان الرقم ميطلعش أعلى من الحقيقة.',
      run: function (v) {
        if (!(v.q > 0) || !(v.inlet > 0)) {
          return { error: 'دخل التصرف وزيوت المدخل صح الأول' };
        }
        var inLoad = v.q * v.inlet / 1000;
        var inState = band(v.inlet, [
          { max: 50, tone: 'good', label: 'حمل زيوت معتاد', advice: 'تابع مصيدة الزيوت والكاشطة في مواعيدها وسجل الرقم.', robot: 'حمل الزيوت معتاد' },
          { max: 100, tone: 'warn', label: 'حمل زيوت مرتفع', advice: 'راجع مصيدة الدهون ونضفها، راجع الكاشطة السطحية، ودور على مصدر الزيوت، مطعم أو ورشة أو صرف صناعي داخل على الشبكة.', robot: 'حمل الزيوت مرتفع' },
          { max: null, tone: 'bad', label: 'حمل زيوت خطر على الحوض', advice: 'بلغ مسؤول التشغيل، الزيوت هتعمل طبقة على الوش وتغطي الحمأة وتضعف انتقال الأكسجين وتعمل رغوة وريحة، ولازم المصدر يتراجع ومصيدة الدهون تشتغل بكفاءة قبل ما الزيوت توصل للحوض.', robot: 'خطر.. بلغ المسؤول' }
        ]);
        var extra = [], warn = '';
        if (v.outlet > 0) {
          var outLoad = v.q * v.outlet / 1000;
          var outState = band(v.outlet, [
            { max: 10, tone: 'good', label: 'إزالة كويسة', advice: 'كمل على نفس التشغيل وتابع الكاشطة والمصيدة.' },
            { max: 20, tone: 'warn', label: 'زيوت بدأت تعدي', advice: 'راجع الكاشطة ومصيدة الدهون، وراجع سرعة السحب وزمن الترسيب لو ده حوض SBR.' },
            { max: null, tone: 'bad', label: 'زيوت خارجة مع المياه', advice: 'بلغ مسؤول التشغيل، راجع الطبقة السطحية والكاشطة فوراً، وراجع مصدر الزيوت في المدخل.' }
          ]);
          var eff = (v.inlet - v.outlet) / v.inlet * 100;
          extra.push({ label: 'حمل الزيوت الخارج', value: fmt(outLoad, 2), unit: 'كجم/يوم', state: outState });
          extra.push({ label: 'حمل الزيوت المزال', value: fmt(inLoad - outLoad, 2), unit: 'كجم/يوم' });
          extra.push({ label: 'كفاءة الإزالة', value: fmt(eff, 1), unit: '%' });
          if (v.outlet > v.inlet) {
            warn = 'زيوت المخرج أعلى من زيوت المدخل. راجع أرقام المعمل والعينات، لأن المخرج مينفعش يبقى أعلى من المدخل إلا لو فيه طبقة زيوت متراكمة بتخرج أو عينة غلط.';
          } else if (eff < 70 && v.inlet > 50) {
            warn = 'الإزالة ضعيفة على الحمل ده، راجع المصيدة والكاشطة قبل ما تلوم الحوض.';
          }
        }
        return { value: fmt(inLoad, 2), unit: 'كجم/يوم', state: inState, extra: extra, warn: warn, robot: inState.robot };
      }
    }

  ];

  /* ---------------- بناء الكروت ---------------- */
  function build(card) {
    var el = document.createElement('article');
    el.className = 'c-card';
    el.id = 'calc-' + card.id;

    var h = document.createElement('h3');
    h.className = 'c-title';
    h.textContent = card.title;
    el.appendChild(h);

    var ask = document.createElement('p');
    ask.className = 'c-ask';
    ask.textContent = card.ask;
    el.appendChild(ask);

    var inputs = {};
    card.fields.forEach(function (f) {
      var wrap = document.createElement('div');
      wrap.className = 'c-field';
      var lab = document.createElement('label');
      lab.setAttribute('for', 'in-' + card.id + '-' + f.k);
      lab.textContent = f.label;
      var inp = document.createElement('input');
      inp.type = 'number';
      inp.id = 'in-' + card.id + '-' + f.k;
      inp.setAttribute('inputmode', 'decimal');
      inp.setAttribute('min', '0');
      inp.setAttribute('step', 'any');
      inp.placeholder = f.ph || '';
      wrap.appendChild(lab);
      wrap.appendChild(inp);
      el.appendChild(wrap);
      inputs[f.k] = { el: inp, req: !!f.req };
    });

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'c-btn';
    btn.textContent = card.btn;
    el.appendChild(btn);

    var out = document.createElement('div');
    out.className = 'c-out';
    el.appendChild(out);

    if (card.note) {
      var note = document.createElement('p');
      note.className = 'c-note';
      note.textContent = card.note;
      el.appendChild(note);
    }

    function show(html) {
      out.innerHTML = html;
      out.classList.add('is-on');
    }
    function esc(s) {
      return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
      });
    }

    btn.addEventListener('click', function () {
      var v = {}, bad = false;
      Object.keys(inputs).forEach(function (k) {
        var raw = inputs[k].el.value.trim();
        var num = parseFloat(raw.replace(',', '.'));
        if (inputs[k].req && (!raw || !isFinite(num) || num <= 0)) bad = true;
        v[k] = isFinite(num) ? num : 0;
      });
      if (bad) { show('<p class="c-warn">دخل الرقم صح الأول</p>'); return; }

      var r = card.run(v);
      if (r.error) { show('<p class="c-warn">' + esc(r.error) + '</p>'); return; }
      var html = '<p class="c-out__label">النتيجة</p>';

      if (r.boxes) {
        r.boxes.forEach(function (b) {
          html += '<div class="c-box ' + tone(b.state.tone) + '">' +
            '<p class="c-box__t">' + esc(b.title) + '</p>' +
            '<p class="c-box__v">' + esc(b.value) + (b.unit ? ' <small>' + esc(b.unit) + '</small>' : '') + '</p>' +
            '<p class="c-box__a">' + esc(b.state.label) + ' — ' + esc(b.state.advice) + '</p></div>';
        });
      } else {
        html += '<p class="c-out__num">' + esc(r.value) + (r.unit ? '<small>' + esc(r.unit) + '</small>' : '') + '</p>';
        if (r.state) {
          html += '<div class="c-box ' + tone(r.state.tone) + '">' +
            '<p class="c-box__t">' + esc(r.state.label) + '</p></div>';
        }
      }

      if (r.extra && r.extra.length) {
        r.extra.forEach(function (x) {
          html += '<div class="c-box ' + (x.state ? tone(x.state.tone) : '') + '">' +
            '<p class="c-box__t">' + esc(x.label) + '</p>' +
            '<p class="c-box__v">' + esc(x.value) + (x.unit ? ' <small>' + esc(x.unit) + '</small>' : '') + '</p>' +
            (x.state ? '<p class="c-box__a">' + esc(x.state.label) + (x.state.advice ? ' — ' + esc(x.state.advice) : '') + '</p>' : '') +
            (x.note ? '<p class="c-box__a">' + esc(x.note) + '</p>' : '') +
            '</div>';
        });
      }

      if (!r.boxes) {
        var adv = r.state ? r.state.advice : r.advice;
        if (adv) html += '<p class="c-advice"><b>المفروض تعمل ايه:</b> ' + esc(adv) + '</p>';
      }
      if (r.warn) html += '<p class="c-warn">' + esc(r.warn) + '</p>';
      if (r.robot) html += '<p class="c-robot">🤖 ' + esc(r.robot) + '</p>';
      show(html);
    });

    return el;
  }

  /* ---------------- صفحة الحاسبات: أيقونات صغيرة تفتح الحاسبة ---------------- */
  var cards = {};
  var picks = {};
  grid.classList.add('c-grid--pick');

  function open(id, scroll) {
    var card = cards[id];
    if (!card) return;
    Object.keys(cards).forEach(function (k) {
      cards[k].classList.toggle('is-open', k === id);
      if (picks[k]) picks[k].classList.toggle('is-on', k === id);
    });
    if (history.replaceState) history.replaceState(null, '', '#' + id);
    if (scroll !== false) {
      setTimeout(function () {
        var y = card.getBoundingClientRect().top + window.scrollY - 78;
        window.scrollTo({ top: y, behavior: 'smooth' });
      }, 60);
    }
  }

  CARDS.forEach(function (c) {
    var node = build(c);
    cards[c.id] = node;
    grid.appendChild(node);

    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'c-pick__b';
    b.setAttribute('aria-label', 'افتح حاسبة ' + c.short);
    b.innerHTML = '<span class="ico" aria-hidden="true"><svg viewBox="0 0 24 24">' + c.icon + '</svg></span>' +
                  '<span class="c-pick__t">' + c.short + '</span>';
    b.addEventListener('click', function () {
      if (cards[c.id].classList.contains('is-open')) {
        cards[c.id].classList.remove('is-open');
        b.classList.remove('is-on');
        return;
      }
      open(c.id, true);
    });
    picks[c.id] = b;
    pick.appendChild(b);
  });

  var first = (location.hash || '').replace('#', '');
  if (first && cards[first]) open(first, false);

  /* footer: نفس اسم المصمم واسم المحطة زي باقي الصفحات */
  fetch('content.json?t=' + Date.now(), { cache: 'no-store' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) {
      if (!d || !d.site) return;
      var o = document.getElementById('owner');
      var pl = document.getElementById('plant');
      if (o) o.textContent = d.site.owner || '';
      if (pl) pl.textContent = d.site.plant || '';
      if (d.site.title) document.title = 'حاسبات المشغل — ' + d.site.plant;
    })
    .catch(function () {});
})();
