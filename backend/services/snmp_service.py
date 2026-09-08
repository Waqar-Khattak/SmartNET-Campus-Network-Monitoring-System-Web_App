import logging
from typing import Any, Dict, Optional

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------
# Standard MIB-II / HOST-RESOURCES-MIB OIDs
# ---------------------------------------------------------------
OID_SYS_UPTIME = '1.3.6.1.2.1.1.3.0'        # sysUpTime (centiseconds)
OID_SYS_NAME = '1.3.6.1.2.1.1.5.0'           # sysName
OID_IF_IN_OCTETS = '1.3.6.1.2.1.2.2.1.10.1'  # ifInOctets  – interface 1
OID_IF_OUT_OCTETS = '1.3.6.1.2.1.2.2.1.16.1' # ifOutOctets – interface 1
OID_CPU_LOAD = '1.3.6.1.2.1.25.3.3.1.2.1'    # hrProcessorLoad (%)
OID_MEM_TOTAL = '1.3.6.1.2.1.25.2.3.1.5.1'   # hrStorageSize (allocation units)
OID_MEM_USED = '1.3.6.1.2.1.25.2.3.1.6.1'    # hrStorageUsed (allocation units)


def _get_snmp_value(
    host: str,
    community: str,
    oid: str,
    port: int = 161,
    timeout: int = 2,
    retries: int = 1,
) -> Optional[Any]:
    """Fetch a single SNMP OID value using pysnmp hlapi (SNMPv2c)."""
    try:
        from pysnmp.hlapi import (
            SnmpEngine, CommunityData, UdpTransportTarget,
            ContextData, ObjectType, ObjectIdentity, getCmd,
        )

        iterator = getCmd(
            SnmpEngine(),
            CommunityData(community, mpModel=1),  # mpModel=1 → SNMPv2c
            UdpTransportTarget((host, port), timeout=timeout, retries=retries),
            ContextData(),
            ObjectType(ObjectIdentity(oid)),
        )

        error_indication, error_status, _error_index, var_binds = next(iterator)

        if error_indication:
            logger.debug('SNMP error for %s OID %s: %s', host, oid, error_indication)
            return None
        if error_status:
            logger.debug('SNMP status error for %s OID %s: %s', host, oid, error_status.prettyPrint())
            return None

        for var_bind in var_binds:
            return var_bind[1]

        return None

    except ImportError:
        logger.warning('pysnmp is not installed – SNMP polling unavailable.')
        return None
    except Exception as exc:
        logger.error('SNMP exception for %s OID %s: %s', host, oid, exc)
        return None


def get_snmp_metrics(device) -> Dict[str, float]:
    """
    Collect SNMP metrics from a device.
    Returns a dict mapping metric_type → float value.
    Empty dict if SNMP is unreachable or pysnmp is missing.
    """
    host = device.ip_address
    community = device.snmp_community or 'public'
    port = device.snmp_port or 161

    metrics: Dict[str, float] = {}

    # --- Uptime (centiseconds → seconds) ---
    uptime_val = _get_snmp_value(host, community, OID_SYS_UPTIME, port)
    if uptime_val is not None:
        try:
            metrics['uptime'] = float(int(uptime_val)) / 100.0
        except (ValueError, TypeError):
            pass

    # --- CPU usage (%) ---
    cpu_val = _get_snmp_value(host, community, OID_CPU_LOAD, port)
    if cpu_val is not None:
        try:
            metrics['cpu_usage'] = float(int(cpu_val))
        except (ValueError, TypeError):
            pass

    # --- Memory usage (%) ---
    mem_total = _get_snmp_value(host, community, OID_MEM_TOTAL, port)
    mem_used = _get_snmp_value(host, community, OID_MEM_USED, port)
    if mem_total and mem_used:
        try:
            total = int(mem_total)
            used = int(mem_used)
            if total > 0:
                metrics['memory_usage'] = round((used / total) * 100.0, 2)
        except (ValueError, TypeError):
            pass

    # --- Bandwidth (bytes counter, interface 1) ---
    bw_in = _get_snmp_value(host, community, OID_IF_IN_OCTETS, port)
    if bw_in is not None:
        try:
            metrics['bandwidth_in'] = float(int(bw_in))
        except (ValueError, TypeError):
            pass

    bw_out = _get_snmp_value(host, community, OID_IF_OUT_OCTETS, port)
    if bw_out is not None:
        try:
            metrics['bandwidth_out'] = float(int(bw_out))
        except (ValueError, TypeError):
            pass

    return metrics
