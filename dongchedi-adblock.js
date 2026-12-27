// 懂车帝信息流广告卡清理（Cameron）
// 递归移除响应 JSON 中标记为广告的卡片对象；解析失败或无广告时原样返回，绝不影响信息流。
(function () {
  var body = $response.body;
  if (!body) { $done({}); return; }
  var obj;
  try { obj = JSON.parse(body); } catch (e) { $done({}); return; }

  function isAd(o) {
    if (!o || typeof o !== 'object' || Array.isArray(o)) return false;
    if (o.is_ad === true || o.isAd === true || o.is_ads === true) return true;
    if (o.ad_type !== undefined && o.ad_type !== null && o.ad_type !== 0 && o.ad_type !== '') return true;
    if (o.adType !== undefined && o.adType !== null && o.adType !== 0 && o.adType !== '') return true;
    if (typeof o.card_type === 'string' && /ad/i.test(o.card_type)) return true;
    if (typeof o.cardType === 'string' && /ad/i.test(o.cardType)) return true;
    if (typeof o.type === 'string' && /^(ad|advert|promotion|sponsored)$/i.test(o.type)) return true;
    if (o.ad_info || o.adInfo || o.advert_info) return true;
    if (o.raw_ad_data || o.ad_id || o.adId || o.creative_id) return true;
    if (o.is_promotion === true || o.promotion_info || o.sponsored === true) return true;
    if (typeof o.cell_type === 'string' && /ad/i.test(o.cell_type)) return true;
    if (typeof o.label === 'string' && o.label === '\u5e7f\u544a') return true;
    if (typeof o.label_text === 'string' && o.label_text === '\u5e7f\u544a') return true;
    return false;
  }

  var removed = 0;
  function walk(node) {
    if (Array.isArray(node)) {
      var out = [];
      for (var i = 0; i < node.length; i++) {
        if (isAd(node[i])) { removed++; continue; }
        out.push(walk(node[i]));
      }
      return out;
    }
    if (node && typeof node === 'object') {
      for (var k in node) {
        if (/^(splash_ad|splashAd|ad_list|ads|advert_list)$/.test(k)) {
          if (Array.isArray(node[k]) && node[k].length) removed += node[k].length;
          node[k] = Array.isArray(node[k]) ? [] : null;
        } else {
          node[k] = walk(node[k]);
        }
      }
      return node;
    }
    return node;
  }

  try {
    var cleaned = walk(obj);
    if (removed > 0) $done({ body: JSON.stringify(cleaned) });
    else $done({});
  } catch (e) {
    $done({});
  }
})();
