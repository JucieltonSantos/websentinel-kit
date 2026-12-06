"""Manual, explicitly authorized model download. Never called by build/runtime."""
import argparse
import hashlib
import json
from pathlib import Path
from urllib.request import urlopen

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--destination', required=True, type=Path)
parser.add_argument('--allow-download', action='store_true')
args = parser.parse_args()
if not args.allow_download:
    parser.error('Download requires explicit authorization and --allow-download')
root = Path(__file__).resolve().parent.parent
provenance = json.loads((root / 'knowledge/model/provenance.json').read_text())
repo = provenance['model']
revision = provenance['embeddingRevision']
licensed_revision = provenance['licenseEvidenceRevision']

def fetch(url):
    with urlopen(url, timeout=60) as response:
        return response.read()

def metadata(rev):
    data = json.loads(fetch(f'https://huggingface.co/api/models/{repo}/revision/{rev}?blobs=true'))
    if data['sha'] != rev:
        raise ValueError('Unexpected repository revision')
    return data, {entry['rfilename']: entry for entry in data['siblings']}

_, original = metadata(revision)
licensed, licensed_files = metadata(licensed_revision)
if licensed['cardData']['license'] != 'apache-2.0':
    raise ValueError('License-bearing revision has an unexpected license')
card = fetch(provenance['licenseEvidenceUrl'])
if hashlib.sha256(card).hexdigest() != provenance['licenseEvidenceSha256']:
    raise ValueError('License evidence changed')
args.destination.mkdir(parents=True, exist_ok=True)
for entry in provenance['files']:
    name = entry['file']
    if original[name]['blobId'] != licensed_files[name]['blobId'] or original[name]['blobId'] != entry['gitBlobSha1']:
        raise ValueError(f'Model/license blob identity mismatch: {name}')
    if 'lfs' in original[name] and original[name]['lfs']['sha256'] != entry['sha256']:
        raise ValueError(f'Unexpected LFS hash: {name}')
    path = args.destination / name
    data = path.read_bytes() if path.exists() else fetch(f'https://huggingface.co/{repo}/resolve/{revision}/{name}?download=true')
    if len(data) != entry['bytes'] or hashlib.sha256(data).hexdigest() != entry['sha256']:
        raise ValueError(f'Model hash/size mismatch: {name}')
    if 'lfs' not in original[name]:
        blob = b'blob ' + str(len(data)).encode() + b'\0' + data
        if hashlib.sha1(blob).hexdigest() != entry['gitBlobSha1']:
            raise ValueError(f'Git blob mismatch: {name}')
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(data)
print(f"Verified {len(provenance['files'])} files; {provenance['totalBytes']} bytes in {args.destination}")
