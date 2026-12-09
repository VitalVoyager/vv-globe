#!/usr/bin/env python3
"""Uploads the globe's three imagery files to the Cloudflare R2 bucket and checks each one arrived whole.

Run it from the vv-globe folder, after tools/make_tiles.py has finished with "0 land tiles not downloaded yet":
    pip install boto3
    python3 tools/upload_r2.py

It needs the storage access key (two values from Cloudflare: Access Key ID and Secret Access Key).
You copy each one in Cloudflare and press Return here; it is read from the clipboard, so nothing is pasted
into this window. Each is checked for the right shape and asked for again if it is the wrong one.
They are used for this run only, never shown, never written to a file, and the clipboard is cleared after.

Safe to run again: a file already in the bucket at the right size is skipped.
"""
import getpass, os, re, subprocess, sys

ACCOUNT = os.environ.get('R2_ACCOUNT', '661320f33d05e091b1664c63108a1a61')
BUCKET = os.environ.get('R2_BUCKET', 'vv-globe-tiles')
FILES = ['bluemarble.pmtiles', 'blackmarble.pmtiles', 's2-2016.pmtiles']

def clipboard():
    try:
        return subprocess.run(['pbpaste'], capture_output=True, text=True, timeout=5).stdout.strip()
    except Exception:
        return None

def clear_clipboard():
    try: subprocess.run(['pbcopy'], input='', text=True, timeout=5)
    except Exception: pass

def ask(name, length):
    """Takes the value straight from the clipboard, so nothing is pasted into this window.
    Checks its shape (letters a-f and digits, exact length) and asks again until it is right. Never prints the value."""
    while True:
        input('\nIn Cloudflare, click the value under "%s" to copy it. Then come back here and press Return. ' % name)
        v = clipboard()
        if v is None:      # not a Mac: fall back to typing it in
            v = (getpass.getpass('%s (hidden as you paste): ' % name) if length == 64 else input('%s: ' % name)).strip()
        if re.fullmatch('[0-9a-f]{%d}' % length, v or ''):
            print('  Got the %s: %d characters, looks right.' % (name, length)); return v
        if v.startswith('cfat_'): why = 'that is the "Token value", the wrong box'
        elif re.fullmatch('[0-9a-f]{32}', v) and length == 64: why = 'that is the Access Key ID again; the copy of the Secret did not take'
        elif re.fullmatch('[0-9a-f]{64}', v) and length == 32: why = 'that is the Secret Access Key; the Access Key ID is the shorter one above it'
        elif '\n' in v: why = 'more than one line was copied; click the one value only'
        else: why = 'it is %d characters, expected %d' % (len(v), length)
        print('  Not the %s: %s. Try again.' % (name, why))

def main():
    try:
        import boto3
        from botocore.config import Config
        from boto3.s3.transfer import TransferConfig
    except ImportError:
        sys.exit('boto3 is not installed. Run:  pip install boto3   then run this again.')
    missing = [f for f in FILES if not os.path.exists(f)]
    if missing:
        sys.exit('Not found in this folder: %s. Run this from the vv-globe folder.' % ', '.join(missing))
    for f in FILES:
        print('  %-22s %.2f GB' % (f, os.path.getsize(f) / 1e9))
    print('Uploading to bucket "%s".' % BUCKET)
    key = ask('Access Key ID', 32)
    secret = ask('Secret Access Key', 64)
    clear_clipboard()
    kw = dict(signature_version='s3v4', retries={'max_attempts': 8, 'mode': 'standard'})
    try:    # newer boto3 adds checksums R2 does not need; ask for them only when required
        cfg = Config(request_checksum_calculation='when_required', response_checksum_validation='when_required', **kw)
    except TypeError:
        cfg = Config(**kw)
    s3 = boto3.client('s3', endpoint_url='https://%s.r2.cloudflarestorage.com' % ACCOUNT, region_name='auto',
                      aws_access_key_id=key, aws_secret_access_key=secret, config=cfg)
    tc = TransferConfig(multipart_threshold=64 * 1024 * 1024, multipart_chunksize=64 * 1024 * 1024, max_concurrency=4)
    ok = True
    for f in FILES:
        size = os.path.getsize(f)
        try:
            if s3.head_object(Bucket=BUCKET, Key=f)['ContentLength'] == size:
                print('%-22s already in the bucket at the right size, skipped' % f); continue
        except Exception as e:
            code = getattr(e, 'response', {}).get('Error', {}).get('Code', '')
            if code in ('403', 'AccessDenied', 'InvalidAccessKeyId', 'SignatureDoesNotMatch', 'Unauthorized'):
                sys.exit('Cloudflare refused the key (%s). Check the two values and that the key allows '
                         'Object Read & Write on %s. Nothing was uploaded.' % (code, BUCKET))
        done = [0]; last = [-1]
        def progress(n, f=f, size=size):
            done[0] += n; pct = int(100 * done[0] / size)
            if pct != last[0] and pct % 5 == 0:
                last[0] = pct; print('  %s  %d%%' % (f, pct), flush=True)
        try:
            s3.upload_file(f, BUCKET, f, Config=tc, Callback=progress,
                           ExtraArgs={'ContentType': 'application/octet-stream', 'CacheControl': 'public, max-age=86400'})
            got = s3.head_object(Bucket=BUCKET, Key=f)['ContentLength']
        except Exception as e:
            print('%-22s FAILED: %s' % (f, e)); ok = False; continue
        if got == size: print('%-22s uploaded and checked: %d bytes in the bucket, same as on this Mac' % (f, got))
        else: print('%-22s SIZE MISMATCH: %d here, %d in the bucket' % (f, size, got)); ok = False
    print('ALL THREE FILES ARE IN THE BUCKET AND MATCH.' if ok else 'NOT COMPLETE. Send a screenshot; it is safe to run this again.')

if __name__ == '__main__':
    main()
