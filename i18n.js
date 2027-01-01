(() => {
  'use strict';

  const languages = { 'zh-TW': 0, en: 1, ja: 2 };
  const storageKey = 'cutcut-language';
  const messages = {
    'CutCut 像素切割动画生成器 | 图片转果冻切割视频 · FiresChain': ['CutCut 像素切割動畫產生器 | 圖片轉果凍切割影片 · FiresChain', 'CutCut Pixel Slicing Video Maker | FiresChain', 'CutCut ピクセルカット動画メーカー | FiresChain'],
    '像素切割': ['像素切割', 'Pixel Slicing', 'ピクセルカット'],
    '工具目录': ['工具目錄', 'All tools', 'ツール一覧'],
    '深色模式': ['深色模式', 'Dark mode', 'ダークモード'],
    '语言': ['語言', 'Language', '言語'],
    '仅在本地处理': ['僅在本機處理', 'Processed locally', '端末内で処理'],
    '使用说明': ['使用說明', 'How to use', '使い方'],
    '动画预览': ['動畫預覽', 'Animation preview', 'アニメーションプレビュー'],
    '切割动画，点击播放或暂停': ['切割動畫，點一下播放或暫停', 'Slicing animation. Click to play or pause.', 'カットアニメーション。クリックで再生・一時停止'],
    '播放': ['播放', 'Play', '再生'],
    '播放（空格）': ['播放（空白鍵）', 'Play (Space)', '再生（スペース）'],
    '暂停': ['暫停', 'Pause', '一時停止'],
    '重播': ['重播', 'Replay', 'もう一度再生'],
    '从头播放': ['從頭播放', 'Play from start', '最初から再生'],
    '播放进度': ['播放進度', 'Playback position', '再生位置'],
    '切割音效': ['切割音效', 'Cutting sounds', 'カット効果音'],
    '关闭音效（含导出）': ['關閉音效（含匯出）', 'Mute sounds (including export)', '効果音をオフ（書き出しを含む）'],
    '开启音效（含导出）': ['開啟音效（含匯出）', 'Enable sounds (including export)', '効果音をオン（書き出しを含む）'],
    '全屏': ['全螢幕', 'Full screen', '全画面'],
    '退出全屏': ['離開全螢幕', 'Exit full screen', '全画面を終了'],
    '编辑': ['編輯', 'Editor', '編集'],
    '创作设置': ['創作設定', 'Editing settings', '編集設定'],
    '图片': ['圖片', 'Image', '画像'],
    '刀具': ['刀具', 'Knife', '包丁'],
    '文案': ['文案', 'Text', 'テキスト'],
    '音效': ['音效', 'Sound', '効果音'],
    '视频': ['影片', 'Video', '動画'],
    '上传或拖入图片': ['上傳或拖曳圖片', 'Upload or drop an image', '画像を選択・ドロップ'],
    'JPG、PNG、WebP': ['JPG、PNG、WebP', 'JPG, PNG, WebP', 'JPG・PNG・WebP'],
    '示例图片': ['範例圖片', 'Samples', 'サンプル'],
    '重新裁剪': ['重新裁切', 'Recrop', '切り抜き直す'],
    '刀具样式': ['刀具樣式', 'Knife style', '包丁の種類'],
    '显示刀具': ['顯示刀具', 'Show knife', '包丁を表示'],
    '主厨刀': ['主廚刀', 'Chef’s knife', '牛刀'],
    '中式菜刀': ['中式菜刀', 'Cleaver', '中華包丁'],
    '陶瓷刀': ['陶瓷刀', 'Ceramic', 'セラミック'],
    '刀面倾角': ['刀面傾角', 'Blade tilt', '刃の傾き'],
    '果冻回弹': ['果凍回彈', 'Jelly bounce', 'ゼリーの弾み'],
    '台面': ['檯面', 'Surface', '台の素材'],
    '枫木': ['楓木', 'Maple', 'メープル'],
    '胡桃木': ['胡桃木', 'Walnut', 'クルミ'],
    '白石': ['白石', 'White stone', '白い石'],
    '顶部文案': ['頂部文字', 'Header text', '上部テキスト'],
    '看开头': ['看開頭', 'View start', '冒頭を見る'],
    '留空不显示': ['留空即隱藏', 'Leave blank to hide', '空欄で非表示'],
    '结尾揭晓': ['結尾揭曉', 'Ending reveal', '最後の答え'],
    '看结尾': ['看結尾', 'View ending', '最後を見る'],
    '填写答案或寄语，可留空': ['輸入答案或留言，可留空', 'Optional answer or message', '答えやメッセージ（任意）'],
    '计数器': ['計數器', 'Counter', 'カウンター'],
    '全部': ['全部', 'Both', '両方'],
    '刀数': ['刀數', 'Cuts', 'カット数'],
    '刀': ['刀', 'cuts', '回'],
    '像素': ['像素', 'Pixels', 'ピクセル'],
    '关闭': ['關閉', 'Close', '閉じる'],
    '无': ['無', 'Off', 'なし'],
    '关闭计数器': ['關閉計數器', 'Hide counter', 'カウンターを非表示'],
    '结尾显示高清原图': ['結尾顯示高畫質原圖', 'Show full-res image at the end', '最後に高画質の元画像を表示'],
    '试听': ['試聽', 'Listen', '試聴'],
    '音效风格': ['音效風格', 'Sound style', '効果音の種類'],
    '果冻': ['果凍', 'Jelly', 'ゼリー'],
    '自然': ['自然', 'Natural', '自然'],
    '清脆': ['清脆', 'Crisp', 'シャープ'],
    '轻柔': ['輕柔', 'Soft', 'やわらか'],
    '音量': ['音量', 'Volume', '音量'],
    '预览和导出时开启音效': ['預覽和匯出時開啟音效', 'Enable sounds in preview and export', 'プレビューと書き出しに効果音を付ける'],
    '画面比例': ['畫面比例', 'Aspect ratio', '縦横比'],
    '分辨率': ['解析度', 'Resolution', '解像度'],
    '帧率': ['影格率', 'Frame rate', 'フレーム率'],
    '动画设置': ['動畫設定', 'Animation settings', 'アニメーション設定'],
    '保留图片并恢复默认设置': ['保留圖片並還原預設設定', 'Restore defaults and keep the image', '画像を残して初期設定に戻す'],
    '恢复默认': ['還原預設', 'Reset', '初期設定に戻す'],
    '切割精度': ['切割精度', 'Slice grid', '分割数'],
    '播放速度': ['播放速度', 'Speed', '再生速度'],
    '调整视频规格': ['調整影片規格', 'Adjust video settings', '動画設定を変更'],
    '调整视频规格，当前 {spec}': ['調整影片規格，目前為 {spec}', 'Adjust video settings. Current: {spec}', '動画設定を変更。現在は {spec}'],
    '导出视频': ['匯出影片', 'Export video', '動画を書き出す'],
    '选图': ['選圖', 'Choose an image', '画像を選ぶ'],
    '上传图片，拖动和缩放来取景，或直接选用示例。图片只在本机处理。': [
      '上傳圖片，拖曳與縮放來取景，或直接選用範例。圖片只在本機處理。',
      'Upload an image and drag or zoom to frame it, or pick a sample. Images are processed on this device.',
      '画像を選び、ドラッグやズームで構図を調整します。サンプル画像も使えます。画像は端末内で処理します。',
    ],
    '预览': ['預覽', 'Preview', 'プレビュー'],
    '点击画面或按空格键播放、暂停。拖动进度条可以查看任意一刀。': [
      '點一下畫面或按空白鍵播放、暫停。拖曳進度列可查看任意一刀。',
      'Click the preview or press Space to play and pause. Drag the timeline to jump to any cut.',
      '画面をクリックするかスペースキーで再生・一時停止します。シークバーを動かすと任意のカットを確認できます。',
    ],
    '调整': ['調整', 'Adjust', '調整'],
    '在「刀具」里调整回弹和台面，在「文案」里设置提问、答案和计数。文字留空即可隐藏。': [
      '在「刀具」調整回彈和檯面，在「文案」設定提問、答案和計數。文字留空即可隱藏。',
      'Use Knife to adjust bounce and surface, and Text to set the prompt, answer, and counter. Leave a text field blank to hide it.',
      '「包丁」で弾み方と台の素材を、「テキスト」で質問・答え・カウンターを設定します。テキストは空欄にすると表示されません。',
    ],
    '导出': ['匯出', 'Export', '書き出し'],
    '在「视频」里选择画幅和画质。默认从头导出 MP4，部分浏览器使用 WebM。静音设置会应用到成片，导出时请保持页面可见。': [
      '在「影片」選擇畫面比例和畫質。預設從頭匯出 MP4，部分瀏覽器使用 WebM。靜音設定會套用至影片，匯出時請讓頁面保持可見。',
      'Choose the aspect ratio and quality in Video. Export starts from the beginning and uses MP4 by default or WebM in some browsers. The video follows your sound setting. Keep this page visible while exporting.',
      '「動画」で縦横比と画質を選びます。最初から MP4 形式で書き出しますが、一部のブラウザーでは WebM になります。効果音の設定も反映されます。書き出し中はこのページを表示したままにしてください。',
    ],
    '取消裁剪': ['取消裁切', 'Cancel crop', '切り抜きをキャンセル'],
    '调整画面': ['調整畫面', 'Frame image', '構図を調整'],
    '拖动或用方向键移动图片': ['拖曳或按方向鍵移動圖片', 'Drag or use arrow keys to move the image', 'ドラッグまたは矢印キーで画像を移動'],
    '缩放': ['縮放', 'Zoom', 'ズーム'],
    '图片缩放': ['圖片縮放', 'Image zoom', '画像のズーム'],
    '使用图片': ['使用圖片', 'Use image', 'この画像を使う'],
    '跳过': ['略過', 'Skip', 'スキップ'],
    '正在导出视频': ['正在匯出影片', 'Exporting video', '動画を書き出し中'],
    '导出进度': ['匯出進度', 'Export progress', '書き出しの進行状況'],
    '保存视频': ['儲存影片', 'Save video', '動画を保存'],
    '保存 {format} 视频': ['儲存 {format} 影片', 'Save {format} video', '{format} 動画を保存'],
    '取消导出': ['取消匯出', 'Cancel export', '書き出しをキャンセル'],
    '请保持页面打开': ['請保持頁面開啟', 'Keep this page open', 'このページを開いたままにしてください'],
    '视频已生成': ['影片已產生', 'Video is ready', '動画の書き出し完了'],
    '含音效': ['含音效', 'With sound', '効果音あり'],
    '静音': ['靜音', 'Muted', '効果音なし'],
    '导出失败': ['匯出失敗', 'Export failed', '書き出しに失敗しました'],
    '导出失败，请重试。': ['匯出失敗，請重試。', 'Export failed. Try again.', '書き出しに失敗しました。もう一度お試しください。'],
    '录制视频时请保持此页面可见，然后重试。': ['錄製影片時請讓此頁面保持可見，然後重試。', 'Keep this page visible while recording, then try again.', '録画中はこのページを表示したままにして、もう一度お試しください。'],
    '录制视频超时，请重试。': ['錄製影片逾時，請重試。', 'Recording timed out. Try again.', '録画がタイムアウトしました。もう一度お試しください。'],
    '浏览器录制视频失败。': ['瀏覽器錄製影片失敗。', 'The browser could not record the video.', 'ブラウザーで動画を録画できませんでした。'],
    '浏览器未录制到视频帧。': ['瀏覽器未錄製到影片影格。', 'The browser captured no video frames.', 'ブラウザーで動画フレームを録画できませんでした。'],
    '当前浏览器无法导出视频，请在新版浏览器中重试。': [
      '目前的瀏覽器無法匯出影片，請使用較新版的瀏覽器重試。',
      'This browser cannot export video. Try again in a newer browser.',
      'このブラウザーでは書き出せません。新しいバージョンでお試しください。',
    ],
    '浏览器无法录制声音，请重试。': ['瀏覽器無法錄製聲音，請重試。', 'The browser could not record audio. Try again.', 'ブラウザーで音声を録音できませんでした。もう一度お試しください。'],
    '当前浏览器未能录制视频，请重试或更换浏览器。': [
      '目前的瀏覽器未能錄製影片，請重試或更換瀏覽器。',
      'The browser could not record the video. Try again or use another browser.',
      '動画を録画できませんでした。もう一度試すか、別のブラウザーをお試しください。',
    ],
    '视频时长必须大于零。': ['影片長度必須大於零。', 'The video duration must be greater than zero.', '動画の長さは 0 秒より長くしてください。'],
    '当前浏览器无法播放音效，已切换为静音': ['目前的瀏覽器無法播放音效，已切換為靜音', 'This browser cannot play sounds. Sound is now muted.', '効果音を再生できないため、ミュートに切り替えました。'],
    '当前浏览器无法试听音效': ['目前的瀏覽器無法試聽音效', 'This browser cannot preview sounds.', 'このブラウザーでは効果音を試聴できません。'],
    '第几刀能猜出来？': ['第幾刀能猜出來？', 'How many cuts until you guess?', '何回切ったらわかる？'],
    '猜对了吗？': ['猜對了嗎？', 'Did you guess right?', '正解できた？'],
    '最近上传的图片': ['最近上傳的圖片', 'Last uploaded image', '最後に追加した画像'],
    '橘猫': ['橘貓', 'Ginger cat', '茶トラ猫'],
    '雪山': ['雪山', 'Snowy mountain', '雪山'],
    '草莓': ['草莓', 'Strawberry', 'いちご'],
    '向日葵': ['向日葵', 'Sunflower', 'ひまわり'],
    '请选择 JPG、PNG、WebP、BMP 或 AVIF 图片': [
      '請選擇 JPG、PNG、WebP、BMP 或 AVIF 圖片',
      'Choose a JPG, PNG, WebP, BMP, or AVIF image.',
      'JPG、PNG、WebP、BMP、AVIF のいずれかの画像を選んでください。',
    ],
    '图片读取失败，请换一张图片再试': ['無法讀取圖片，請換一張圖片再試', 'Could not read this image. Try another one.', '画像を読み込めませんでした。別の画像をお試しください。'],
    '历史记录': ['歷史紀錄', 'History', '履歴'],
    '删除': ['刪除', 'Delete', '削除'],
    '删除这张图片？': ['刪除這張圖片？', 'Delete this image?', 'この画像を削除しますか？'],
    '删除失败，请重试。': ['刪除失敗，請重試。', 'Could not delete. Try again.', '削除できませんでした。もう一度お試しください。'],
    '清空': ['清除全部', 'Clear all', 'すべて削除'],
    '取消': ['取消', 'Cancel', 'キャンセル'],
    '清空图片历史？': ['清除圖片歷史紀錄？', 'Clear image history?', '画像の履歴を消去しますか？'],
    '仅删除本机保存的图片和裁剪记录。': ['僅刪除本機儲存的圖片和裁切紀錄。', 'This deletes the images and crops saved in this browser.', 'このブラウザーに保存した画像と切り抜きの記録を削除します。'],
    '浏览器无法保存历史，本次仍可使用。': ['瀏覽器無法儲存歷史紀錄，本次仍可使用。', 'History is unavailable. You can still use this image.', '履歴を保存できませんでした。この画像は引き続き使用できます。'],
    '无法读取这张图片': ['無法讀取這張圖片', 'Could not read this image', 'この画像を読み込めませんでした'],
    '仅在此浏览器保留最近 12 张图片，可随时删除。': [
      '僅在此瀏覽器保留最近 12 張圖片，可隨時刪除。',
      'This browser keeps your 12 latest images. Delete them anytime.',
      '最近の画像 12 枚をこのブラウザーに保存します。いつでも削除できます。',
    ],
    '已保存的图片': ['已儲存的圖片', 'Saved images', '保存済みの画像'],
    '最近使用': ['最近使用', 'Recent', '最近の画像'],
    '图片历史': ['圖片歷史紀錄', 'Image history', '画像の履歴'],
    '管理': ['管理', 'Manage', '管理'],
    '完成': ['完成', 'Done', '完了'],
    '移除': ['移除', 'Remove', '削除'],
    '清空记录': ['清除紀錄', 'Clear history', '履歴を消去'],
    '图片 {n}': ['圖片 {n}', 'Image {n}', '画像 {n}'],
    '重新选择图片': ['重新選擇圖片', 'Choose a different image', '画像を選び直す'],
    '语言偏好仅本次有效。': ['語言偏好僅於本次有效。', 'Your language choice applies to this session only.', '言語設定はこのセッションでのみ有効です。'],
  };

  const originalTitle = document.title;
  const attributeNames = ['aria-label', 'title', 'placeholder', 'alt'];
  const originalTexts = [];
  const originalAttributes = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (node.nodeType === Node.ELEMENT_NODE && node.matches('script, style, svg, option, #exportStatus, #notice')) {
        return NodeFilter.FILTER_REJECT;
      }
      return NodeFilter.FILTER_ACCEPT;
    },
  });

  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.nodeType === Node.TEXT_NODE) {
      const original = node.data;
      const key = original.trim();
      if (Object.hasOwn(messages, key)) originalTexts.push({ node, original, key });
    } else {
      for (const name of attributeNames) {
        const key = node.getAttribute(name);
        if (Object.hasOwn(messages, key)) originalAttributes.push({ node, name, key });
      }
    }
  }

  let language = 'zh-CN';

  function tr(key) {
    return Object.hasOwn(messages, key) ? messages[key][languages[language]] ?? key : key;
  }

  function setLanguage(code) {
    language = Object.hasOwn(languages, code) ? code : 'zh-CN';
    document.documentElement.lang = language;
    document.title = tr(originalTitle);
    for (const { node, original, key } of originalTexts) node.data = original.replace(key, () => tr(key));
    for (const { node, name, key } of originalAttributes) node.setAttribute(name, tr(key));
    const control = document.getElementById('language');
    if (control) control.value = language;
    try { localStorage.setItem(storageKey, language); } catch {}
  }

  window.tr = tr;
  window.setLanguage = setLanguage;
  let savedLanguage;
  try { savedLanguage = localStorage.getItem(storageKey); } catch {}
  setLanguage(savedLanguage);
})();
