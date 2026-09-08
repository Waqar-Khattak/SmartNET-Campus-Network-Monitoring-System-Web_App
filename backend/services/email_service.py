"""Email notification service for campus network alerts."""
import logging
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from typing import List

logger = logging.getLogger(__name__)


def send_alert_email(
    subject: str,
    body_html: str,
    recipients: List[str],
    app_config: dict,
) -> bool:
    """
    Send an alert email via SMTP.
    Returns True on success, False on failure.
    Does nothing if MAIL_ENABLED is False or no recipients configured.
    """
    if not app_config.get('MAIL_ENABLED'):
        return False
    if not recipients:
        return False

    server   = app_config.get('MAIL_SERVER', 'smtp.gmail.com')
    port     = app_config.get('MAIL_PORT', 587)
    use_tls  = app_config.get('MAIL_USE_TLS', True)
    username = app_config.get('MAIL_USERNAME', '')
    password = app_config.get('MAIL_PASSWORD', '')
    from_addr = app_config.get('MAIL_FROM') or username

    msg = MIMEMultipart('alternative')
    msg['Subject'] = subject
    msg['From']    = from_addr
    msg['To']      = ', '.join(recipients)
    msg.attach(MIMEText(body_html, 'html'))

    try:
        if use_tls:
            smtp = smtplib.SMTP(server, port, timeout=10)
            smtp.ehlo()
            smtp.starttls()
        else:
            smtp = smtplib.SMTP_SSL(server, port, timeout=10)
        smtp.ehlo()
        if username and password:
            smtp.login(username, password)
        smtp.sendmail(from_addr, recipients, msg.as_string())
        smtp.quit()
        logger.info('Alert email sent to %s: %s', recipients, subject)
        return True
    except Exception as exc:
        logger.error('Failed to send alert email: %s', exc)
        return False


def build_alert_email(device_name: str, ip_address: str, alert_type: str, message: str) -> tuple:
    """Build subject + HTML body for an alert email."""
    type_labels = {
        'device_down':  ('🔴 Device Down',          '#f85149'),
        'high_cpu':     ('🟡 High CPU Usage',        '#e3b341'),
        'high_memory':  ('🟡 High Memory Usage',     '#e3b341'),
        'high_bandwidth': ('🟡 High Bandwidth',      '#e3b341'),
    }
    emoji_label, color = type_labels.get(alert_type, ('⚠️ Alert', '#e3b341'))
    subject = f'[CampusNet] {emoji_label}: {device_name}'

    html = f"""
    <html><body style="font-family:Arial,sans-serif;background:#0d1117;color:#e6edf3;padding:24px;">
      <div style="max-width:480px;margin:0 auto;background:#161b22;border-radius:8px;
                  border:1px solid #30363d;overflow:hidden;">
        <div style="background:{color};padding:12px 20px;">
          <h2 style="margin:0;color:#fff;font-size:16px;">{emoji_label}</h2>
        </div>
        <div style="padding:20px;">
          <table style="width:100%;border-collapse:collapse;font-size:14px;">
            <tr><td style="color:#8b949e;padding:4px 0;width:120px;">Device</td>
                <td style="font-weight:600;">{device_name}</td></tr>
            <tr><td style="color:#8b949e;padding:4px 0;">IP Address</td>
                <td>{ip_address}</td></tr>
            <tr><td style="color:#8b949e;padding:4px 0;">Alert Type</td>
                <td>{alert_type.replace('_', ' ').title()}</td></tr>
            <tr><td style="color:#8b949e;padding:4px 0;vertical-align:top;">Details</td>
                <td>{message}</td></tr>
          </table>
          <p style="margin-top:16px;font-size:12px;color:#8b949e;">
            This is an automated alert from CampusNet Network Monitor.
          </p>
        </div>
      </div>
    </body></html>
    """
    return subject, html
