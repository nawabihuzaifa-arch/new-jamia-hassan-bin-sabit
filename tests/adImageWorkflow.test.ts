// Comprehensive Integration & Unit Tests for Advertisement Image / Banner Upload & Lifecycle
// Tests JPG/JPEG/PNG/WEBP validation, storage upload + honest fallback, CRUD persistence,
// placement rendering filters, event notifications, and Video Ad independence.

import assert from 'node:assert';

// Lightweight browser environment polyfills for Node.js execution
const memoryStorage = new Map<string, string>();
const dispatchedEvents: string[] = [];

(globalThis as any).localStorage = {
  getItem: (k: string) => memoryStorage.get(k) ?? null,
  setItem: (k: string, v: string) => { memoryStorage.set(k, v); },
  removeItem: (k: string) => { memoryStorage.delete(k); },
  clear: () => { memoryStorage.clear(); }
};

(globalThis as any).sessionStorage = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
  clear: () => {}
};

(globalThis as any).CustomEvent = class MockCustomEvent {
  type: string;
  constructor(type: string) {
    this.type = type;
  }
};

(globalThis as any).window = {
  localStorage: (globalThis as any).localStorage,
  dispatchEvent: (ev: any) => {
    dispatchedEvents.push(ev?.type || 'unknown');
    return true;
  }
};

(globalThis as any).FileReader = class MockFileReader {
  result: string | null = null;
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;

  async readAsDataURL(file: File) {
    try {
      const buf = Buffer.from(await file.arrayBuffer());
      const mime = file.type || 'image/png';
      this.result = `data:${mime};base64,${buf.toString('base64')}`;
      this.onload?.();
    } catch {
      this.onerror?.();
    }
  }
};

async function runTests() {
  process.env.VITE_APP_ENV = 'development';
  process.env.VITE_SUPABASE_URL = 'https://mock-unit-test.supabase.co';
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_mock_unit_test_key';

  const { supabaseDataService } = await import('../src/services/supabaseDataService');
  const { supabase } = await import('../src/services/supabaseClient');
  const { getKolkataCurrentDate } = await import('../src/utils/adScheduleUtils');

  console.log('--- RUNNING ADVERTISEMENT IMAGE / BANNER WORKFLOW TESTS ---');

  // Preserve original supabase.storage so we never touch remote storage in unit tests
  const originalStorage = supabase ? (supabase as any).storage : null;

  try {
    // 1. Format Validation: Reject unsupported formats (.gif, .svg, .pdf, .mp4)
    console.log('Test 1: Unsupported image formats & invalid files are rejected');
    const gifFile = new File([new Uint8Array([1, 2, 3])], 'banner.gif', { type: 'image/gif' });
    const svgFile = new File([new Uint8Array([1, 2, 3])], 'vector.svg', { type: 'image/svg+xml' });
    const pdfFile = new File([new Uint8Array([1, 2, 3])], 'doc.pdf', { type: 'application/pdf' });
    const spoofedSvg = new File([new Uint8Array([1, 2, 3])], 'tricky.svg', { type: 'image/png' });
    const emptyPng = new File([], 'empty.png', { type: 'image/png' });
    const hugeJpg = new File([new Uint8Array(11 * 1024 * 1024)], 'huge.jpg', { type: 'image/jpeg' });

    const rGif = await supabaseDataService.uploadAdvertisementImage(gifFile);
    const rSvg = await supabaseDataService.uploadAdvertisementImage(svgFile);
    const rPdf = await supabaseDataService.uploadAdvertisementImage(pdfFile);
    const rSpoof = await supabaseDataService.uploadAdvertisementImage(spoofedSvg);
    const rEmpty = await supabaseDataService.uploadAdvertisementImage(emptyPng);
    const rHuge = await supabaseDataService.uploadAdvertisementImage(hugeJpg);

    assert.strictEqual(rGif.success, false, '.gif must be rejected');
    assert.strictEqual(rSvg.success, false, '.svg must be rejected');
    assert.strictEqual(rPdf.success, false, '.pdf must be rejected');
    assert.strictEqual(rSpoof.success, false, 'spoofed .svg extension must be rejected');
    assert.strictEqual(rEmpty.success, false, '0-byte file must be rejected');
    assert.strictEqual(rHuge.success, false, '>10MB file must be rejected');
    console.log('  ✓ Unsupported formats, empty files, and >10MB files rejected cleanly');

    // 2. Supported Formats (JPG, JPEG, PNG, WEBP) with Cloud Storage success
    console.log('Test 2: JPG, JPEG, PNG, WEBP upload succeeds cleanly via 10 MB advertisement-images bucket');
    if (supabase) {
      (supabase as any).storage = {
        from: (bucket: string) => {
          assert.strictEqual(bucket, 'advertisement-images');
          return {
            upload: async (path: string) => ({ data: { path }, error: null }),
            getPublicUrl: (path: string) => ({
              data: { publicUrl: `https://mock.supabase.co/storage/v1/object/public/advertisement-images/${path}` }
            })
          };
        }
      };
    }

    const sampleBytes = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
    const validFiles = [
      { file: new File([sampleBytes], 'ramadan.jpg', { type: 'image/jpeg' }), fmt: 'jpg' },
      { file: new File([sampleBytes], 'admissions.jpeg', { type: 'image/jpeg' }), fmt: 'jpeg' },
      { file: new File([sampleBytes], 'banner.png', { type: 'image/png' }), fmt: 'png' },
      { file: new File([sampleBytes], 'promo.webp', { type: 'image/webp' }), fmt: 'webp' }
    ];

    for (const item of validFiles) {
      const res = await supabaseDataService.uploadAdvertisementImage(item.file);
      assert.strictEqual(res.success, true, `${item.file.name} must succeed`);
      assert.strictEqual(res.format, item.fmt, `${item.file.name} format must be ${item.fmt}`);
      assert.strictEqual(res.storage_type, 'cloud', 'Must report cloud storage when Supabase upload succeeds');
      assert.ok(res.file_url?.startsWith('https://mock.supabase.co/storage/v1/object/public/advertisement-images/'), 'Must return verified publicUrl');
      assert.ok(res.storage_path?.startsWith('ad_images/'), 'Must include storage_path');
    }
    console.log('  ✓ JPG, JPEG, PNG, WEBP cloud upload to advertisement-images verified');

    // 3. Honest fallback when Supabase Storage returns RLS / bucket error in Preview Mode (no live session)
    console.log('Test 3: Honest local fallback in unauthenticated preview mode & strict error in live session when Bucket advertisement-images not found');
    if (supabase) {
      (supabase as any).storage = {
        from: () => ({
          upload: async () => ({ data: null, error: { message: 'Bucket not found' } }),
          getPublicUrl: () => ({ data: { publicUrl: '' } })
        })
      };
    }

    const fallbackRes = await supabaseDataService.uploadAdvertisementImage(
      new File([sampleBytes], 'local-banner.png', { type: 'image/png' })
    );
    assert.strictEqual(fallbackRes.success, true, 'Fallback local preview should succeed for valid image in preview mode');
    assert.strictEqual(fallbackRes.storage_type, 'storage_error_fallback', 'Must honestly mark storage_error_fallback');
    assert.ok(fallbackRes.file_url?.startsWith('data:image/png;base64,'), 'Must provide Data URL preview');
    assert.ok(fallbackRes.cloud_notice?.toLowerCase().includes('bucket "advertisement-images" not found'), 'Must explicitly diagnose missing advertisement-images bucket');

    // When a live Supabase Auth session exists and the bucket is missing, upload must return explicit error (not silently save data URL)
    const originalAuth = supabase ? (supabase as any).auth : null;
    if (supabase) {
      (supabase as any).auth = {
        ...originalAuth,
        getSession: async () => ({ data: { session: { user: { id: 'pres-uuid-1' } } } })
      };
    }
    const liveBucketErrRes = await supabaseDataService.uploadAdvertisementImage(
      new File([sampleBytes], 'live-banner.png', { type: 'image/png' })
    );
    assert.strictEqual(liveBucketErrRes.success, false, 'Live session with missing bucket must report explicit failure');
    assert.ok(liveBucketErrRes.error?.includes('Bucket "advertisement-images" not found'), 'Error message must clearly identify missing bucket');
    if (supabase && originalAuth) {
      (supabase as any).auth = originalAuth;
    }
    console.log('  ✓ Preview fallback and live-session Bucket-not-found error verified');

    // 4. Create, Update, Replace Image, Filter Placements, Pause/Resume & Delete Image Ad
    console.log('Test 4: Full Image Advertisement CRUD, Validation & Placement Visibility');
    const today = getKolkataCurrentDate();

    // Reject missing image on image ad
    const missingImgCreate = await supabaseDataService.createAdvertisement({
      title: 'Missing Image Test',
      description: 'Should fail validation',
      media_type: 'image',
      image_url: '   ',
      destination_link: 'admissions',
      placement: 'notice_bar',
      start_date: today,
      end_date: today,
      display_frequency: 'continuous',
      status: 'active'
    }, 'president');
    assert.strictEqual(missingImgCreate.success, false, 'Image ad without image_url must fail validation');

    // Reject non-president actor
    const unauthorizedCreate = await supabaseDataService.createAdvertisement({
      title: 'Unauthorized',
      description: 'Should fail',
      media_type: 'image',
      image_url: 'https://example.com/banner.jpg',
      destination_link: 'admissions',
      placement: 'notice_bar',
      start_date: today,
      end_date: today,
      display_frequency: 'continuous',
      status: 'active'
    }, 'student');
    assert.strictEqual(unauthorizedCreate.success, false, 'Non-president must not be able to create ads');

    // Create valid Image/Banner ad
    dispatchedEvents.length = 0;
    const created = await supabaseDataService.createAdvertisement({
      title: 'Verified Banner Ad',
      title_ur: 'مصدقہ بینر اشتہار',
      description: 'Banner ad for Notice Bar placement',
      description_ur: 'نوٹس بار کے لیے بینر اشتہار',
      media_type: 'image',
      image_url: fallbackRes.file_url!,
      image_storage_type: fallbackRes.storage_type,
      image_format: fallbackRes.format,
      image_file_name: fallbackRes.file_name,
      destination_link: 'admissions',
      placement: 'notice_bar',
      start_date: today,
      end_date: today,
      display_frequency: 'continuous',
      status: 'active'
    }, 'president');
    assert.strictEqual(created.success, true, 'Valid Image/Banner ad creation must succeed');
    assert.ok(created.ad?.id, 'Created ad must have ID');
    assert.strictEqual(created.ad?.created_by, 'Qari Muhammad Huzaifa Nawabi (President)', 'Default creator attribution must reflect Qari Muhammad Huzaifa Nawabi');
    assert.strictEqual(created.ad?.video_url, undefined, 'Image ad must not attach video_url');
    assert.ok(dispatchedEvents.includes('jh_advertisements_updated'), 'Creating ad must emit jh_advertisements_updated');

    // Active placement lookup should include the new notice_bar ad
    const noticeAds = await supabaseDataService.getActiveAdvertisements('notice_bar');
    assert.ok(noticeAds.some(a => a.id === created.ad!.id), 'Created active ad must appear in notice_bar placement');

    // Update / replace image
    const updated = await supabaseDataService.updateAdvertisement(created.ad!.id, {
      image_url: 'https://mock.supabase.co/storage/v1/object/public/advertisements/ad_images/replaced.webp',
      image_storage_type: 'cloud',
      image_format: 'webp',
      placement: 'homepage_hero'
    }, 'president');
    assert.strictEqual(updated.success, true, 'Replacing image & placement must succeed');
    const heroAds = await supabaseDataService.getActiveAdvertisements('homepage_hero');
    assert.ok(heroAds.some(a => a.id === created.ad!.id), 'Updated ad must appear in homepage_hero');

    // Delete cleanup
    const deleted = await supabaseDataService.deleteAdvertisement(created.ad!.id, 'president');
    assert.strictEqual(deleted.success, true, 'Deleting test ad must succeed');
    const afterDeleteHero = await supabaseDataService.getActiveAdvertisements('homepage_hero');
    assert.ok(!afterDeleteHero.some(a => a.id === created.ad!.id), 'Deleted ad must no longer appear in active ads');
    console.log('  ✓ Image Advertisement CRUD, permission check, placement routing, and cleanup verified');

    // 5. Verify Video Advertisements remain completely unaffected
    console.log('Test 5: Video Advertisement workflow remains intact and independent');
    const videoRes = await supabaseDataService.createAdvertisement({
      title: 'Video Independence Check',
      description: 'Ensure video ads still validate and save without breaking',
      media_type: 'video',
      image_url: '', // optional poster
      video_url: 'https://example.com/campus.mp4',
      video_loop: true,
      video_format: 'mp4',
      video_storage_type: 'external_url',
      destination_link: 'courses',
      placement: 'courses_section',
      start_date: today,
      end_date: today,
      display_frequency: 'continuous',
      status: 'active'
    }, 'president');
    assert.strictEqual(videoRes.success, true, 'Video ad creation with optional poster must still succeed');
    assert.strictEqual(videoRes.ad?.media_type, 'video');
    assert.strictEqual(videoRes.ad?.video_url, 'https://example.com/campus.mp4');
    await supabaseDataService.deleteAdvertisement(videoRes.ad!.id, 'president');
    console.log('  ✓ Video Advertisement independence verified');

    // 6. Safe Reference-Counted Cloud Media Cleanup on Delete
    console.log('Test 6: Deleting an ad cleans up unreferenced cloud files while protecting shared media');
    const removedStorageObjects: Array<{ bucket: string; paths: string[] }> = [];
    if (supabase) {
      (supabase as any).storage = {
        from: (bucket: string) => ({
          upload: async (path: string) => ({ data: { path }, error: null }),
          getPublicUrl: (path: string) => ({
            data: { publicUrl: `https://mock.supabase.co/storage/v1/object/public/${bucket}/${path}` }
          }),
          remove: async (paths: string[]) => {
            removedStorageObjects.push({ bucket, paths });
            return { data: paths, error: null };
          }
        })
      };
    }

    const sharedImagePath = 'ad_images/shared_ramadan_banner.png';
    const sharedImageUrl = `https://mock.supabase.co/storage/v1/object/public/advertisement-images/${sharedImagePath}`;
    const adShare1 = await supabaseDataService.createAdvertisement({
      title: 'Shared Media Ad 1',
      description: 'First ad using shared cloud banner',
      media_type: 'image',
      image_url: sharedImageUrl,
      image_storage_path: sharedImagePath,
      image_storage_type: 'cloud',
      image_format: 'png',
      destination_link: 'admissions',
      placement: 'top_banner',
      start_date: today,
      end_date: today,
      display_frequency: 'continuous',
      status: 'active'
    }, 'president');
    const adShare2 = await supabaseDataService.createAdvertisement({
      title: 'Shared Media Ad 2',
      description: 'Second ad reusing the same cloud banner',
      media_type: 'image',
      image_url: sharedImageUrl,
      image_storage_path: sharedImagePath,
      image_storage_type: 'cloud',
      image_format: 'png',
      destination_link: 'courses',
      placement: 'notice_bar',
      start_date: today,
      end_date: today,
      display_frequency: 'continuous',
      status: 'active'
    }, 'president');
    assert.strictEqual(adShare1.success, true);
    assert.strictEqual(adShare2.success, true);

    const del1 = await supabaseDataService.deleteAdvertisement(adShare1.ad!.id, 'president');
    assert.strictEqual(del1.success, true);
    assert.strictEqual(removedStorageObjects.length, 0, 'Must NOT delete cloud file while Ad 2 still references it');
    assert.ok(del1.skipped_shared_media_paths?.includes(`advertisement-images/${sharedImagePath}`));

    const del2 = await supabaseDataService.deleteAdvertisement(adShare2.ad!.id, 'president');
    assert.strictEqual(del2.success, true);
    assert.strictEqual(removedStorageObjects.length, 1, 'Must clean up cloud file once no remaining ads reference it');
    assert.strictEqual(removedStorageObjects[0].bucket, 'advertisement-images');
    assert.deepStrictEqual(removedStorageObjects[0].paths, [sharedImagePath]);
    console.log('  ✓ Shared vs unreferenced cloud media cleanup verified');

    // 7. Local/Demo Ad Preservation & Safe Cloud Migration
    console.log('Test 7: Local ads are preserved on remote sync and safely migrated to Supabase');
    const localImgAd = await supabaseDataService.createAdvertisement({
      title: 'Pre-Migration Local Banner',
      description: 'Created locally before DB migration',
      media_type: 'image',
      image_url: fallbackRes.file_url!,
      image_storage_type: 'local_preview',
      image_format: 'png',
      image_file_name: 'pre-migration.png',
      destination_link: 'admissions',
      placement: 'top_banner',
      start_date: today,
      end_date: today,
      display_frequency: 'continuous',
      status: 'active'
    }, 'president');
    const localBlobAd = await supabaseDataService.createAdvertisement({
      title: 'Pre-Migration Blob Video',
      description: 'Browser blob video that cannot be serialized cross-device',
      media_type: 'video',
      image_url: '',
      video_url: 'blob:https://localhost:3000/mock-video-id',
      video_storage_type: 'local_preview',
      video_format: 'mp4',
      destination_link: 'courses',
      placement: 'courses_section',
      start_date: today,
      end_date: today,
      display_frequency: 'continuous',
      status: 'active'
    }, 'president');
    assert.strictEqual(localImgAd.success, true);
    assert.strictEqual(localBlobAd.success, true);

    const backupJson = supabaseDataService.exportLocalAdvertisementsBackup();
    assert.ok(backupJson.includes('Pre-Migration Local Banner'), 'Backup export must contain local ads');

    const upsertedRows: any[] = [];
    const origFrom = supabase ? (supabase as any).from : null;
    const origAuth2 = supabase ? (supabase as any).auth : null;
    if (supabase) {
      (supabase as any).auth = {
        ...origAuth2,
        getSession: async () => ({
          data: { session: { user: { id: 'pres-uuid-live', user_metadata: { full_name: 'Huzaifa Nawabi' } } } }
        })
      };
      (supabase as any).from = (table: string) => {
        if (table === 'advertisements') {
          return {
            select: () => ({
              order: async () => ({
                data: [{
                  id: 'remote-ad-99',
                  title: 'Existing Remote Ad',
                  description: 'Already in Supabase',
                  media_type: 'image',
                  image_url: 'https://mock.supabase.co/storage/v1/object/public/advertisement-images/ad_images/existing.jpg',
                  destination_link: 'admissions',
                  destination_type: 'in_app',
                  placement: 'notice_bar',
                  start_date: today,
                  end_date: today,
                  display_frequency: 'continuous',
                  status: 'active',
                  created_at: new Date().toISOString(),
                  impression_count: 10,
                  click_count: 1
                }],
                error: null
              })
            }),
            upsert: async (rows: any[]) => {
              upsertedRows.push(...rows);
              return { error: null };
            },
            delete: () => ({ eq: async () => ({ error: null }) })
          };
        }
        return origFrom ? origFrom.call(supabase, table) : null;
      };
    }

    try {
      (globalThis as any).__jhAdsTableMissing = false;
      const mergedAds = await supabaseDataService.getAdvertisements('president');
      assert.ok(mergedAds.some(a => a.id === 'remote-ad-99'), 'Remote DB ad must be returned');
      assert.ok(mergedAds.some(a => a.id === localImgAd.ad!.id), 'Unsynced local custom banner must NOT be dropped on remote sync');
      assert.ok(mergedAds.some(a => a.id === localBlobAd.ad!.id), 'Unsynced local custom video must NOT be dropped on remote sync');

      const migRes = await supabaseDataService.migrateLocalAdvertisementsToSupabase('president');
      assert.strictEqual(migRes.success, true, 'Migration should complete cleanly for supported ads');
      assert.strictEqual(migRes.migratedCount, 1, 'Data-URL image ad must be uploaded & migrated to cloud');
      assert.strictEqual(migRes.needsMediaReupload.length, 1, 'Blob video ad must be flagged safely for re-upload');
      assert.strictEqual(upsertedRows.length, 1);
      assert.ok(
        upsertedRows[0].image_url.startsWith('https://mock.supabase.co/storage/v1/object/public/advertisement-images/ad_images/'),
        'Migrated local image must have permanent Supabase Cloud URL'
      );
    } finally {
      if (supabase) {
        if (origFrom) (supabase as any).from = origFrom;
        if (origAuth2) (supabase as any).auth = origAuth2;
      }
      await supabaseDataService.deleteAdvertisement(localImgAd.ad!.id, 'president').catch(() => {});
      await supabaseDataService.deleteAdvertisement(localBlobAd.ad!.id, 'president').catch(() => {});
    }
    console.log('  ✓ Local advertisement preservation & safe cloud migration verified');

    console.log('--- ALL ADVERTISEMENT IMAGE / BANNER WORKFLOW TESTS PASSED (100%) ---');
  } finally {
    if (supabase && originalStorage) {
      (supabase as any).storage = originalStorage;
    }
  }
}

runTests().catch(err => {
  console.error('TEST FAILURE:', err);
  process.exit(1);
});
