/**
 * Sri Abimanyu Portfolio - Google Sheets contact form backend
 * This project should be created from Extensions > Apps Script
 * inside the destination Google Spreadsheet (container-bound script).
 */
const SHEET_NAME = "Contacts";
const HEADERS = ["Timestamp", "Subject", "Message"];

function getContactsSheet_() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  if (!spreadsheet) {
    throw new Error("No spreadsheet is connected. Open Apps Script from your Google Sheet.");
  }

  let sheet = spreadsheet.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = spreadsheet.insertSheet(SHEET_NAME);

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
  }

  return sheet;
}

function jsonResponse_(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  return ContentService.createTextOutput(
    "Sri Abimanyu Portfolio API is running. Submit the contact form using POST."
  );
}

function doPost(e) {
  try {
    if (!e || !e.parameter) {
      return jsonResponse_({ success: false, message: "No form data received." });
    }

    const subject = String(e.parameter.subject || "").trim();
    const message = String(e.parameter.body || "").trim();

    if (!subject || !message) {
      return jsonResponse_({
        success: false,
        message: "Subject and message are required."
      });
    }

    if (subject.length > 200 || message.length > 5000) {
      return jsonResponse_({
        success: false,
        message: "Subject or message is too long."
      });
    }

    // Prevent spreadsheet formula execution from visitor-submitted text.
    const safeSubject = protectCell_(subject);
    const safeMessage = protectCell_(message);

    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      const sheet = getContactsSheet_();
      sheet.appendRow([new Date(), safeSubject, safeMessage]);
    } finally {
      lock.releaseLock();
    }

    return jsonResponse_({ success: true, message: "Enquiry saved." });
  } catch (error) {
    console.error(error);
    return jsonResponse_({
      success: false,
      message: "The enquiry could not be saved. Check Apps Script executions."
    });
  }
}

function protectCell_(value) {
  return /^[=+\-@\t\r]/.test(value) ? "'" + value : value;
}
