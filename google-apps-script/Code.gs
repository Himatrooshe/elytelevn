/**
 * elyteelevn: Google Sheet backup of orders and customers, plus order confirmation email.
 * Paste this into Extensions > Apps Script of an empty Google Sheet.
 */
var SHOP_NAME = 'Elyte Elevn';
// Your email address gets an alert for every new order. Leave '' to turn alerts off.
var OWNER_EMAIL = '';

var SHEETS = {
  Orders: ['Order No', 'Date', 'Status', 'Payment', 'Payment method', 'Customer', 'Phone', 'Email', 'Address', 'Delivery area', 'Items', 'Subtotal', 'Delivery', 'Discount', 'Total', 'Source', 'Notes', 'Updated', 'Email sent', 'Owner alerted'],
  Customers: ['Phone', 'Name', 'Email', 'Address', 'Notes', 'Added', 'Updated']
};

/** Run this once from the editor: it creates the tabs, the secret key and asks for permission. */
function setup() {
  Object.keys(SHEETS).forEach(function (name) { getSheet(name); });
  var properties = PropertiesService.getScriptProperties();
  var secret = properties.getProperty('SECRET');
  if (!secret) {
    secret = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
    properties.setProperty('SECRET', secret);
  }
  Logger.log('Emails left today: ' + MailApp.getRemainingDailyQuota());
  Logger.log('SHEETS_WEBHOOK_SECRET=' + secret);
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var data = JSON.parse(e.postData.contents);
    var secret = PropertiesService.getScriptProperties().getProperty('SECRET');
    if (!secret || data.secret !== secret) return reply({ ok: false, error: 'Wrong secret key' });
    lock.waitLock(30000);
    var result = { ok: true, emailed: false };
    if (data.customer) saveCustomer(data.customer);
    if (data.order) {
      var row = saveOrder(data.order);
      if (data.sendEmail) {
        // "sendEmail" marks a new order. The two emails succeed or fail on their own.
        if (OWNER_EMAIL) {
          var alert = sendOnce(row, 'Owner alerted', function () { sendOwnerAlert(data.order); });
          result.ownerEmailed = alert.sent;
          if (alert.error) result.ownerError = alert.error;
        }
        if (data.order.email) {
          var confirmation = sendOnce(row, 'Email sent', function () { sendConfirmation(data.order); });
          result.emailed = confirmation.sent;
          if (confirmation.error) result.emailError = confirmation.error;
        }
      }
    }
    return reply(result);
  } catch (error) {
    return reply({ ok: false, error: String(error.message || error) });
  } finally {
    lock.releaseLock();
  }
}

/** Sends an email unless this order's column already shows it went out. */
function sendOnce(row, column, send) {
  var sheet = getSheet('Orders');
  var number = SHEETS.Orders.indexOf(column) + 1;
  sheet.getRange(1, number).setValue(column).setFontWeight('bold');
  var cell = sheet.getRange(row, number);
  if (cell.getValue()) return { sent: false };
  // The order is already saved, so an email problem is reported without losing the backup.
  try {
    send();
    cell.setValue(new Date());
    return { sent: true };
  } catch (error) {
    return { sent: false, error: String(error.message || error) };
  }
}

function reply(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}

function getSheet(name) {
  var book = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = book.getSheetByName(name) || book.insertSheet(name);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(SHEETS[name]);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, SHEETS[name].length).setFontWeight('bold');
  }
  return sheet;
}

/** A leading apostrophe keeps text as text: phone zeros stay and nothing runs as a formula. */
function asText(value) {
  return typeof value === 'string' && value !== '' ? "'" + value : value;
}

/** Updates the row whose first column matches the key, or adds a new row. Returns the row number. */
function upsert(name, key, values) {
  var sheet = getSheet(name);
  var last = sheet.getLastRow();
  var keys = last > 1 ? sheet.getRange(2, 1, last - 1, 1).getValues() : [];
  var row = last + 1;
  for (var i = 0; i < keys.length; i++) {
    if (String(keys[i][0]) === String(key)) { row = i + 2; break; }
  }
  sheet.getRange(row, 1, 1, values.length).setValues([values.map(asText)]);
  return row;
}

function saveCustomer(c) {
  upsert('Customers', c.phone, [c.phone, c.name, c.email, c.address, c.notes, new Date(c.createdAt), new Date()]);
}

/** Writes every column except "Email sent", so that mark survives later updates. */
function saveOrder(o) {
  var items = o.items.map(function (i) {
    return i.quantity + ' x ' + i.name + ' (' + i.color + ' / ' + i.size + ') @ Tk ' + i.price;
  }).join('\n');
  return upsert('Orders', o.number, [o.number, new Date(o.createdAt), o.status, o.paymentStatus, o.paymentMethod, o.name, o.phone, o.email, o.address, o.area, items, o.subtotal, o.deliveryFee, o.discount, o.total, o.source, o.notes, new Date()]);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

function money(value) {
  return 'Tk ' + Number(value).toLocaleString('en-US');
}

/* ---------- Email design ---------- */

var FONT = 'font-family:Helvetica,Arial,sans-serif;';
var LABEL = 'font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#8a8a8a;';

function multiline(value) {
  return escapeHtml(value).replace(/\n/g, '<br>');
}

/** The shared frame: black brand header, large title, content and footer. */
function layout(preview, kicker, title, intro, content, footer) {
  return '<div style="display:none;max-height:0;overflow:hidden">' + escapeHtml(preview) + '</div>' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1f1ef;' + FONT + '"><tr><td align="center" style="padding:24px 12px">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;color:#111111;border-radius:10px;overflow:hidden">' +
    '<tr><td align="center" style="background:#0b0b0b;padding:26px 20px;color:#ffffff;font-size:22px;font-weight:bold;font-style:italic;letter-spacing:5px">' + SHOP_NAME.toUpperCase() + '</td></tr>' +
    '<tr><td align="center" style="padding:34px 28px 8px"><div style="' + LABEL + '">' + escapeHtml(kicker) + '</div>' +
    '<div style="font-size:30px;font-weight:bold;line-height:1.25;margin:10px 0">' + escapeHtml(title) + '</div>' +
    '<div style="font-size:14px;line-height:1.6;color:#555555">' + intro + '</div></td></tr>' +
    content +
    '<tr><td align="center" style="padding:22px 28px 28px;border-top:1px solid #eeeeee;font-size:12px;line-height:1.6;color:#8a8a8a">' + footer + '</td></tr>' +
    '</table></td></tr></table>';
}

function orderTable(o) {
  var rows = o.items.map(function (i) {
    return '<tr><td style="padding:14px 0;border-bottom:1px solid #eeeeee;font-size:14px;line-height:1.5"><b>' + escapeHtml(i.name) + '</b><br>' +
      '<span style="color:#8a8a8a;font-size:12px">' + escapeHtml(i.color + ' / ' + i.size) + ' &nbsp;&middot;&nbsp; Qty ' + i.quantity + '</span></td>' +
      '<td align="right" valign="top" style="padding:14px 0 14px 12px;border-bottom:1px solid #eeeeee;font-size:14px;white-space:nowrap">' + money(i.price * i.quantity) + '</td></tr>';
  }).join('');
  function line(label, value) {
    return '<tr><td style="padding:5px 0;font-size:13px;color:#555555">' + label + '</td><td align="right" style="padding:5px 0;font-size:13px;color:#555555">' + value + '</td></tr>';
  }
  return '<tr><td style="padding:20px 28px"><div style="' + LABEL + 'padding-bottom:4px;border-bottom:2px solid #111111">Order summary</div>' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0">' + rows +
    '<tr><td colspan="2" style="height:10px"></td></tr>' +
    line('Subtotal', money(o.subtotal)) + line('Delivery', money(o.deliveryFee)) + (o.discount ? line('Discount', '- ' + money(o.discount)) : '') +
    '<tr><td style="padding:14px 0 0;font-size:18px;font-weight:bold">Total</td><td align="right" style="padding:14px 0 0;font-size:22px;font-weight:bold">' + money(o.total) + '</td></tr>' +
    '</table></td></tr>';
}

/** A grey box of labelled details. Values must already be safe HTML. */
function details(heading, pairs) {
  var rows = pairs.map(function (pair) {
    return '<tr><td valign="top" style="padding:6px 16px 6px 0;font-size:13px;color:#8a8a8a;white-space:nowrap">' + pair[0] + '</td>' +
      '<td style="padding:6px 0;font-size:14px;line-height:1.5">' + pair[1] + '</td></tr>';
  }).join('');
  return '<tr><td style="padding:0 28px 24px"><div style="background:#f6f6f4;border-radius:8px;padding:18px 20px"><div style="' + LABEL + 'padding-bottom:8px">' + heading + '</div>' +
    '<table role="presentation" cellpadding="0" cellspacing="0">' + rows + '</table></div></td></tr>';
}

function itemLines(o) {
  return o.items.map(function (i) {
    return '- ' + i.quantity + ' x ' + i.name + ' (' + i.color + ' / ' + i.size + ') = ' + money(i.price * i.quantity);
  }).join('\n');
}

function sendOwnerAlert(o) {
  var link = 'color:#111111;font-weight:bold';
  var customer = [
    ['Name', escapeHtml(o.name)],
    ['Phone', '<a href="tel:' + escapeHtml(o.phone) + '" style="' + link + '">' + escapeHtml(o.phone) + '</a>'],
    ['Email', o.email ? escapeHtml(o.email) : 'Not given'],
    ['Address', multiline(o.address)],
    ['Area', escapeHtml(o.area)]
  ];
  var order = [['Payment', escapeHtml(o.paymentMethod)], ['Source', escapeHtml(o.source)], ['Notes', o.notes ? multiline(o.notes) : 'None']];
  var message = {
    to: OWNER_EMAIL,
    name: SHOP_NAME + ' orders',
    subject: 'New order ' + o.number + ' - ' + money(o.total),
    // Shown by email apps that cannot display the design.
    body: ['New order ' + o.number, '', 'Customer: ' + o.name, 'Phone: ' + o.phone, 'Email: ' + (o.email || 'not given'), 'Address: ' + o.address,
      'Area: ' + o.area, '', itemLines(o), '', 'Delivery: ' + money(o.deliveryFee), 'Discount: ' + money(o.discount), 'Total: ' + money(o.total),
      'Payment: ' + o.paymentMethod, 'Source: ' + o.source, 'Notes: ' + (o.notes || 'none')].join('\n'),
    htmlBody: layout(o.name + ' ordered ' + money(o.total), 'New order', o.number, '<b>' + escapeHtml(o.name) + '</b> placed an order worth <b>' + money(o.total) + '</b>.',
      details('Customer', customer) + orderTable(o) + details('Order details', order), 'Order alert from your ' + SHOP_NAME + ' admin panel.')
  };
  if (o.email) message.replyTo = o.email;
  MailApp.sendEmail(message);
}

function sendConfirmation(o) {
  var delivery = [['Name', escapeHtml(o.name)], ['Phone', escapeHtml(o.phone)], ['Address', multiline(o.address)], ['Payment', escapeHtml(o.paymentMethod)]];
  var text = ['Hi ' + o.name + ', we have received your order ' + o.number + '.', '', itemLines(o), '', 'Total: ' + money(o.total), 'Delivery to: ' + o.address].join('\n');
  var html = layout('We have received your order ' + o.number, 'Order received', 'Thank you!',
    'Hi ' + escapeHtml(o.name) + ', we have received your order <b>' + escapeHtml(o.number) + '</b>.',
    orderTable(o) + details('Delivery details', delivery), 'Reply to this email if anything is wrong.<br>' + SHOP_NAME);
  MailApp.sendEmail({ to: o.email, subject: SHOP_NAME + ' order ' + o.number + ' received', body: text, htmlBody: html, name: SHOP_NAME });
}
