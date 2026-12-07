/** RSS 2.0 e Atom 1.0; XmlService é fornecido pelo Apps Script. */
function parseFeedXml(xml, source) {
  var root = XmlService.parse(xml).getRootElement();
  function children(node, name) { return node.getChildren().filter(function (c) { return c.getName() === name; }); }
  function text(node, name) { var c = children(node, name)[0]; return c ? c.getValue() : ''; }
  var entries;
  if (root.getName() === 'rss') {
    var channel = children(root, 'channel')[0];
    if (!channel) throw new Error('RSS sem channel.');
    entries = children(channel, 'item');
  } else if (root.getName() === 'feed') entries = children(root, 'entry');
  else throw new Error('Formato de feed não suportado.');
  return entries.map(function (entry) {
    var link = children(entry, 'link').find(function (c) {
      var rel = c.getAttribute('rel'); return !rel || rel.getValue() === 'alternate';
    });
    var href = link && link.getAttribute('href');
    return {title: text(entry, 'title'), url: href ? href.getValue() : link ? link.getValue() : '',
      summary: text(entry, 'encoded') || text(entry, 'content') || text(entry, 'description') || text(entry, 'summary'),
      published: text(entry, 'pubDate') || text(entry, 'published') || text(entry, 'updated'), source: source};
  });
}
if (typeof module !== 'undefined') module.exports = parseFeedXml;
