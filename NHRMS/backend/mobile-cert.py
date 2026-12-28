from cryptography import x509
from cryptography.hazmat.primitives import hashes, serialization as ser
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.x509.oid import NameOID, ExtendedKeyUsageOID
from pathlib import Path
from datetime import datetime,timezone,timedelta
import ipaddress
base=Path('mobile-local')
cfg=dict(line.split('=',1) for line in (base/'mobile.env').read_text().splitlines() if line)
domain=str(ipaddress.IPv4Address(cfg['MOBILE_BIND'])).replace('.','-')+'.sslip.io'
assert cfg['WEB_ORIGIN']=='https://'+domain+':9443'
now=datetime.now(timezone.utc)
def key():return ec.generate_private_key(ec.SECP256R1())
def name(s):return x509.Name([x509.NameAttribute(NameOID.COMMON_NAME,s)])
ca,leaf=key(),key()
issuer=name('NHRMS temporary mobile test')
def build(subject,k,root):
 return (x509.CertificateBuilder().subject_name(subject).issuer_name(issuer).public_key(k.public_key())
 .serial_number(x509.random_serial_number()).not_valid_before(now-timedelta(minutes=5)).not_valid_after(now+timedelta(days=14))
 .add_extension(x509.BasicConstraints(root,0 if root else None),True)
 .add_extension(x509.KeyUsage(not root,False,False,False,False,root,root,False,False),True)
 .add_extension(x509.SubjectKeyIdentifier.from_public_key(k.public_key()),False)
 .add_extension(x509.AuthorityKeyIdentifier.from_issuer_public_key(ca.public_key()),False))
root=build(issuer,ca,True).add_extension(x509.NameConstraints([x509.DNSName(domain)],None),True).sign(ca,hashes.SHA256())
cert=build(name(domain),leaf,False).add_extension(x509.SubjectAlternativeName([x509.DNSName(domain)]),False).add_extension(x509.ExtendedKeyUsage([ExtendedKeyUsageOID.SERVER_AUTH]),False).sign(ca,hashes.SHA256())
for path,data in [('mobile.key',leaf.private_bytes(ser.Encoding.PEM,ser.PrivateFormat.PKCS8,ser.NoEncryption())),('mobile.crt',cert.public_bytes(ser.Encoding.PEM)),('mobile-ca.pem',root.public_bytes(ser.Encoding.PEM)),('NHRMS-test-ca.crt',root.public_bytes(ser.Encoding.DER))]:
 with (base/path).open('xb') as file:file.write(data)
print(root.fingerprint(hashes.SHA256()).hex(),cert.not_valid_after_utc)
