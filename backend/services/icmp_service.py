import subprocess
import platform
import logging

logger = logging.getLogger(__name__)


def ping_device(ip_address: str, timeout: int = 2) -> bool:
    """
    Ping a host via ICMP.  Returns True if reachable, False otherwise.
    Works on both Windows and Linux/macOS without requiring root privileges.
    """
    try:
        system = platform.system().lower()
        if system == 'windows':
            cmd = ['ping', '-n', '1', '-w', str(timeout * 1000), ip_address]
        else:
            cmd = ['ping', '-c', '1', '-W', str(timeout), ip_address]

        result = subprocess.run(
            cmd,
            capture_output=True,
            text=True,
            timeout=timeout + 3,
        )
        return result.returncode == 0
    except subprocess.TimeoutExpired:
        logger.warning('Ping timeout for %s', ip_address)
        return False
    except FileNotFoundError:
        logger.error('ping command not found on this system')
        return False
    except Exception as exc:
        logger.error('Ping error for %s: %s', ip_address, exc)
        return False
