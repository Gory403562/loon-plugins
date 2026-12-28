// 美团外卖开屏广告清理（Cameron）
// 只处理 loadInfo/openscreen 等开屏配置接口响应：清空广告相关数组/字段，保留其它配置。
let body = $response.body;
try {
  const obj = JSON.parse(body);
  const adKey = /(^|_)(ad|ads|advert|splash|openscreen|open_screen|startpicture|start_picture|brandcpt|bizad)(_|$)/i;
  const walk = (node) => {
    if (Array.isArray(node)) { node.forEach(walk); return; }
    if (node && typeof node === 'object') {
      for (const k of Object.keys(node)) {
        if (adKey.test(k)) {
          if (Array.isArray(node[k])) node[k] = [];
          else if (node[k] && typeof node[k] === 'object') node[k] = {};
          else node[k] = null;
        } else walk(node[k]);
      }
    }
  };
  walk(obj);
  body = JSON.stringify(obj);
} catch (e) {}
$done({ body });
