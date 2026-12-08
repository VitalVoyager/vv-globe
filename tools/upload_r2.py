#!/usr/bin/env python3
"""Uploads the globe's three imagery files to the Cloudflare R2 bucket and checks each one arrived whole.

Run it from the vv-globe folder, after tools/make_tiles.py has finished with "0 land tiles not downloaded yet":
    pip install boto3
    python3 tools/upload_r2.py

It asks for the storage access key (two values from Cloudflare: Access Key ID and Secret Access Key).
You type or paste them yourself. They are used for this run only and are not written to any file.
The secret is not shown on screen while you paste it.

Safe to run again: a file already in the bucket at the right size is skipped.
"""
import getpass, os, sys

ACCOUNT = os.environ.get('R2_ACCOUNT', '661320f33d05e091b1664c63108a1a61')
BUCKET = os.environ.get('R2_BUCKET', 'vv-globe-tiles')
FILES = ['bluemarble.pmtiles', 'blackmarble.pmtiles', 's2-2016.pmtiles']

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
    key = input('Access Key ID: ').strip()
    secret = getpass.getpass('Secret Access Key (hidden as you paste): ').strip()
    if not key or not secret:
        sys.exit('Both values are needed. Nothing was uploaded.')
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
