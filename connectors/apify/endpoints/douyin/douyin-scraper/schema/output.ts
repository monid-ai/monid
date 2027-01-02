import { z } from "zod";

/**
 * plutonus/douyin-scraper — dataset ITEM schema, scaffolded from the actor's
 * PUBLISHED storages.dataset.fields on 2026-12-23 via
 * scripts/apify-scaffold.ts. Passthrough DOCUMENTATION (design D29):
 * non-strict, every field optional ("required" stripped) — output
 * validation can never fail a paid run over vendor drift; the drift
 * suite reports field additions/removals informationally.
 */
export const zDouyinScraperOutputItem = z.object({
    keyword: z.string().optional(),
    awemeId: z.string().optional(),
    publicUrl: z.string().describe(
        "Historical constructed /video/ URL for the exact item ID. Use postUrl when type-aware navigation is available.",
    ).optional(),
    itemType: z.enum(["VIDEO", "IMAGE", "UNKNOWN", "CONFLICT"]).optional(),
    caption: z.string().optional(),
    createTimeUnixSeconds: z.number().int().optional(),
    authorId: z.string().describe(
        "Exact native account UID string for identity and joins.",
    ).optional(),
    authorSecUid: z.string().describe(
        "Exact opaque native scoped creator UID for supported profile references.",
    ).optional(),
    authorUniqueId: z.string().describe(
        "Legacy native editable public handle slot. Use creatorPublicIdentifier for the preferred available public identifier.",
    ).optional(),
    authorNickname: z.string().optional(),
    authorVerified: z.boolean().describe(
        "Literal author.is_verified from the item representation. This can disagree with the verification code or display label.",
    ).optional(),
    authorVerificationType: z.number().int().min(0).describe(
        "Undecoded author.verification_type code, independent of the Boolean flag and displayed label.",
    ).optional(),
    authorVideoCount: z.number().int().min(0).describe(
        "Native search author.aweme_count slot. Search zeros have unconfirmed availability. Separate from creatorProfileCounters.",
    ).optional(),
    authorFollowerCount: z.number().int().min(0).describe(
        "Native search author.follower_count slot. Search zeros have unconfirmed availability. Even positive values can differ from independent creatorProfileCounters.",
    ).optional(),
    authorFollowingCount: z.number().int().min(0).describe(
        "Native search author.following_count slot. Search zeros have unconfirmed availability. Separate from creatorProfileCounters.",
    ).optional(),
    authorTotalFavorited: z.number().int().min(0).describe(
        "Native search author.total_favorited slot for received likes. Search zeros have unconfirmed availability. Separate from creatorProfileCounters.",
    ).optional(),
    likeCount: z.number().int().min(0).optional(),
    commentCount: z.number().int().min(0).optional(),
    collectCount: z.number().int().min(0).optional(),
    shareCount: z.number().int().min(0).optional(),
    playCount: z.number().int().min(0).describe(
        "Literal statistics.play_count from search. Search zeros have unconfirmed measurement availability. See counterAvailability before analysis.",
    ).optional(),
    downloadCount: z.number().int().min(0).optional(),
    forwardCount: z.number().int().min(0).optional(),
    viewCount: z.number().int().min(0).describe(
        "Literal statistics.view_count when supplied. Search zeros have unconfirmed measurement availability. See counterAvailability. Exposure and engagement have separate meanings.",
    ).optional(),
    musicId: z.string().optional(),
    musicTitle: z.string().optional(),
    musicAuthor: z.string().optional(),
    videoDuration: z.number().optional(),
    videoWidth: z.number().describe(
        "Item-level video.width in source-reported pixels. Rendition and original or decoded dimensions can differ.",
    ).optional(),
    videoHeight: z.number().describe(
        "Item-level video.height in source-reported pixels. Rendition and original or decoded dimensions can differ.",
    ).optional(),
    hashtags: z.array(z.object({
        id: z.string().optional(),
        name: z.string().optional(),
    })).describe(
        "Bounded native challenge/type-1 annotation union, ordered by source precedence and deduplicated by positive decimal native ID without leading zeros. Conflicting names retain the first valid name. Legacy untyped observations keep historical selection; not a complete platform tag inventory.",
    ).optional(),
    observedReferences: z.array(z.object({
        url: z.string().optional(),
        kind: z.enum(["video", "share"]).optional(),
    })).describe(
        "Observed public references. Native iesdouyin.com share paths match the row ID and type and have their entire query removed. Douyin can redirect to a typed route. Rendering and access depend on the public surface and session.",
    ).optional(),
    itemTitle: z.string().optional(),
    descriptionLanguage: z.string().optional(),
    createTimeIso: z.string().optional(),
    musicAlbum: z.string().optional(),
    musicIsOriginal: z.boolean().optional(),
    videoRatio: z.string().optional(),
    imageCount: z.number().int().min(0).max(50).optional(),
    images: z.array(z.object({
        width: z.number().int().min(1).max(9007199254740991).optional(),
        height: z.number().int().min(1).max(9007199254740991).optional(),
    })).optional(),
    topics: z.array(z.object({
        name: z.string().optional(),
        level: z.number().int().min(0).max(3).optional(),
    })).optional(),
    videoFormat: z.string().describe(
        "Native video.format label for VIDEO items; not decoded-container validation.",
    ).optional(),
    videoVariants: z.array(z.object({
        bitRate: z.number().int().min(1).max(9007199254740991).describe(
            "Source-reported bit_rate; not measured throughput.",
        ).optional(),
        gearName: z.string().optional(),
        qualityType: z.number().int().min(0).max(9007199254740991).describe(
            "Undecoded native quality_type code.",
        ).optional(),
        isH265: z.any().optional(),
        isBytevc1: z.any().optional(),
    })).describe(
        "Ordered native video.bit_rate entries. Quality codes and codec flags are literal source values for each variant, not global video properties or decoded media verification.",
    ).optional(),
    videoCoverDimensions: z.object({
        width: z.number().int().min(1).max(9007199254740991).optional(),
        height: z.number().int().min(1).max(9007199254740991).optional(),
    }).describe(
        "Source-reported video.cover pixel dimensions; no asset URL or downloadability claim.",
    ).optional(),
    authorEnterpriseVerifyReason: z.string().describe(
        "Literal native enterprise_verify_reason, including an observed empty string; does not establish a badge state.",
    ).optional(),
    musicIsOriginalSound: z.boolean().describe(
        "Literal music.is_original_sound; not copyright or reuse permission.",
    ).optional(),
    musicIsCommerceMusic: z.boolean().describe(
        "Literal music.is_commerce_music; not commercial-use clearance.",
    ).optional(),
    musicDurationSeconds: z.number().int().min(0).max(9007199254740991)
        .describe(
            "Duration of the item-associated music representation reported by music.duration in seconds. Track and clip boundaries are unspecified.",
        ).optional(),
    musicSongTitle: z.string().describe(
        "Display title from the same music object’s song.title.",
    ).optional(),
    previewTitle: z.string().describe(
        "Item-level preview_title as supplied by Douyin.",
    ).optional(),
    showAiCorner: z.boolean().describe(
        "Literal video_control.show_ai_corner display hint. This flag cannot establish AI authorship or a creator declaration.",
    ).optional(),
    recommendCount: z.number().int().min(0).max(9007199254740991).describe(
        "Item statistic from statistics.recommend_count.",
    ).optional(),
    whatsappShareCount: z.number().int().min(0).max(9007199254740991).describe(
        "Item statistic from statistics.whatsapp_share_count.",
    ).optional(),
    musicAttributes: z.object({
        isPgc: z.boolean().optional(),
        isMatchedMetadata: z.boolean().optional(),
        isRestricted: z.boolean().optional(),
        canBackgroundPlay: z.boolean().optional(),
        preventDownload: z.boolean().optional(),
        muteShare: z.boolean().optional(),
        userCount: z.number().int().min(0).max(9007199254740991).optional(),
        collectCount: z.number().int().min(0).max(9007199254740991).optional(),
    }).describe(
        "Literal item-associated music flags and reported counters. These flags grant no reuse or download rights.",
    ).optional(),
    videoAttributes: z.object({
        isLongVideo: z.any().optional(),
        isSourceHdr: z.any().describe(
            "Literal source-video HDR code (0 or 1). Decoded HDR and transfer characteristics of a delivered rendition require separate file evidence.",
        ).optional(),
        isH265: z.any().optional(),
        isBytevc1: z.any().optional(),
        hasWatermark: z.boolean().optional(),
        useStaticCover: z.boolean().optional(),
        horizontalType: z.number().int().min(0).max(9007199254740991).describe(
            "Literal source horizontal_type code. Display orientation depends on the file's raster, aspect ratio and rotation metadata.",
        ).optional(),
    }).describe(
        "Literal video-object attributes on VIDEO rows. Codec, HDR and watermark values describe source metadata. Inspect the specific file to determine its codec, color transfer and visual appearance.",
    ).optional(),
    contentAttributes: z.object({
        mediaType: z.number().int().min(0).max(9007199254740991).optional(),
        isFirstVideo: z.boolean().optional(),
        isTop: z.any().optional(),
        isStory: z.any().optional(),
        isSharePost: z.boolean().optional(),
        isImageBeat: z.boolean().optional(),
        isKaraoke: z.boolean().optional(),
        isDuetSing: z.boolean().optional(),
        isVr: z.boolean().optional(),
        itemDuet: z.any().optional(),
        itemReact: z.any().optional(),
        itemStitch: z.any().optional(),
        itemShare: z.any().optional(),
    }).describe(
        "Literal post flags and undecoded native media type. Canonical itemType still owns type authority.",
    ).optional(),
    videoPermissions: z.object({
        allowDownload: z.boolean().optional(),
        allowDuet: z.boolean().optional(),
        allowStitch: z.boolean().optional(),
        allowShare: z.boolean().optional(),
        allowRecord: z.boolean().optional(),
        allowReact: z.boolean().optional(),
        allowMusic: z.boolean().optional(),
        allowDouplus: z.boolean().optional(),
        allowDynamicWallpaper: z.boolean().optional(),
    }).describe(
        "Literal video_control allow flags from the item. Actual action availability may differ.",
    ).optional(),
    interaction: z.object({
        canComment: z.boolean().optional(),
        canShowComment: z.boolean().optional(),
        canShare: z.boolean().optional(),
        canForward: z.boolean().optional(),
        statusAllowComment: z.boolean().optional(),
        statusAllowShare: z.boolean().optional(),
    }).describe(
        "Literal aweme_control and status flags. The two native sources can disagree.",
    ).optional(),
    commerce: z.object({
        isAd: z.boolean().optional(),
        adType: z.number().int().min(0).max(9007199254740991).optional(),
        isLifeItem: z.boolean().optional(),
        isEcomAweme: z.any().optional(),
        withGoods: z.boolean().optional(),
        withFusionGoods: z.boolean().optional(),
        withPromotionalMusic: z.boolean().optional(),
    }).describe(
        "Literal native item commerce flags and ad type. Goods flags do not establish a product cart.",
    ).optional(),
    mentions: z.array(z.object({
        userId: z.string().optional(),
    })).describe(
        "Ordered type-0 text_extra mention annotations, using their native public user IDs.",
    ).optional(),
    contentCategories: z.array(z.object({
        id: z.number().int().min(1).max(9007199254740991).optional(),
        name: z.string().optional(),
        level: z.number().int().min(0).max(3).optional(),
    })).describe(
        "Source video_tag entries with category ID, name and literal level in native order.",
    ).optional(),
    videoVariantFrameRates: z.array(z.object({
        sourceIndex: z.number().int().min(0).max(19).optional(),
        bitRate: z.number().int().min(1).max(9007199254740991).optional(),
        fps: z.number().int().min(1).max(9007199254740991).optional(),
    })).describe(
        "VIDEO-only source-reported frames per second from FPS or fps on the exact zero-based video.bit_rate slot. The two keys must agree when both are present. Measure frame rate from the relevant file.",
    ).optional(),
    videoChapters: z.array(z.object({
        startMs: z.number().int().min(0).max(9007199254740991).optional(),
        endMs: z.number().int().min(1).max(9007199254740991).optional(),
        title: z.string().optional(),
    })).describe(
        "VIDEO-only native chapter titles and ordered, nonoverlapping start and end positions in milliseconds.",
    ).optional(),
    authorProfile: z.object({
        biography: z.string().describe(
            "Exact public creator biography observed in the admitted Search author field, subject to attribution and privacy checks.",
        ).optional(),
        shortId: z.string().describe(
            "Exact source-reported public decimal short ID string. Editable handles use a separate source slot.",
        ).optional(),
        verificationLabel: z.string().describe(
            "Contact-screened native certification display label.",
        ).optional(),
        businessAccountCode: z.any().describe(
            "Literal native certification is_biz_account code.",
        ).optional(),
        isMixUser: z.boolean().describe("Literal native series-user flag.")
            .optional(),
        withFusionShopEntry: z.boolean().describe(
            "Literal native fusion shop entry flag.",
        ).optional(),
    }).describe(
        "Optional public fields from the item's same-author native search snapshot.",
    ).optional(),
    creatorProfileBiography: z.object({
        biography: z.string().optional(),
        source: z.enum(["douyin-native-public-profile"]).optional(),
        observedAt: z.string().optional(),
    }).describe(
        "Exact eligible public user.signature from the independently observed creator profile. Available only when attributable Search signature evidence establishes absence.",
    ).optional(),
    creatorProfileCounters: z.object({
        source: z.enum(["douyin-native-public-profile"]).optional(),
        observedAt: z.string().optional(),
        counters: z.object({
            follower_count: z.string().regex(
                /^(0|[1-9][0-9]{0,18}|ABSENT|UNSUPPORTED_VALUE)$/,
            ).optional(),
            following_count: z.string().optional(),
            aweme_count: z.string().optional(),
            total_favorited: z.string().optional(),
        }).optional(),
    }).describe(
        "Optional public profile snapshot. Counts are unverified decimal strings including zero. ABSENT and UNSUPPORTED_VALUE indicate unavailable values.",
    ).optional(),
    authorAvatars: z.record(z.string(), z.any()).describe(
        "Observed avatar URLs by native author size slot. Dimensions are source-reported.",
    ).optional(),
    musicCovers: z.record(z.string(), z.any()).describe(
        "Observed music cover URLs by native music size slot. Signed URLs may expire.",
    ).optional(),
    videoCover: z.object({
        urls: z.array(z.string()).optional(),
        width: z.number().int().min(1).max(9007199254740991).optional(),
        height: z.number().int().min(1).max(9007199254740991).optional(),
    }).describe(
        "Observed native display cover with source-reported dimensions. Signed URLs may expire.",
    ).optional(),
    videoOriginCover: z.object({
        urls: z.array(z.string()).optional(),
        width: z.number().int().min(1).max(9007199254740991).optional(),
        height: z.number().int().min(1).max(9007199254740991).optional(),
    }).describe("Observed native origin-cover variant. Signed URLs may expire.")
        .optional(),
    videoDynamicCover: z.object({
        urls: z.array(z.string()).optional(),
        width: z.number().int().min(1).max(9007199254740991).optional(),
        height: z.number().int().min(1).max(9007199254740991).optional(),
    }).describe(
        "Observed native dynamic-cover asset on VIDEO rows. Declared object dimensions may be placeholders. Decoded dimensions, format and reachability are unverified.",
    ).optional(),
    slideshowImages: z.array(z.object({
        urls: z.array(z.string()).optional(),
        width: z.number().int().min(1).max(9007199254740991).optional(),
        height: z.number().int().min(1).max(9007199254740991).optional(),
    })).describe(
        "Complete ordered list of eligible slideshow image URLs and source dimensions on IMAGE rows. Missing lists may still have slide dimensions in images. Signed URLs may expire.",
    ).optional(),
    coverImageDownload: z.object({
        status: z.enum([
            "STORED",
            "NO_ELIGIBLE_SOURCE",
            "URL_EXPIRED",
            "REDIRECT_BLOCKED",
            "SOURCE_UNAVAILABLE",
            "SOURCE_TIMEOUT",
            "INVALID_CONTENT",
            "UNSUPPORTED_FORMAT",
            "IMAGE_TOO_LARGE",
            "SOURCE_BYTE_LIMIT",
            "IMAGE_TIME_LIMIT",
            "IMAGE_MEMORY_LIMIT",
            "STORAGE_FAILED",
            "DECODER_UNAVAILABLE",
        ]).optional(),
        file: z.object({
            key: z.string().describe(
                "Record key in storeId when present, otherwise in this run's default key-value store.",
            ).optional(),
            storeId: z.string().describe(
                "Actual Apify key-value store ID for a named destination.",
            ).optional(),
            contentType: z.enum(["image/jpeg", "image/png", "image/webp"])
                .optional(),
            bytes: z.number().int().min(1).max(8388608).optional(),
            sha256: z.string().optional(),
            width: z.number().int().min(1).optional(),
            height: z.number().int().min(1).optional(),
        }).describe(
            "Validated original bytes. Width and height describe the stored raster before applying orientation metadata.",
        ).optional(),
    }).describe(
        "Best-effort download outcome for this post's display cover, when included in the bounded image plan. Only STORED includes a file reference.",
    ).optional(),
    slideshowImageDownloads: z.array(z.object({
        position: z.number().int().min(1).max(50).optional(),
        status: z.enum([
            "STORED",
            "NO_ELIGIBLE_SOURCE",
            "URL_EXPIRED",
            "REDIRECT_BLOCKED",
            "SOURCE_UNAVAILABLE",
            "SOURCE_TIMEOUT",
            "INVALID_CONTENT",
            "UNSUPPORTED_FORMAT",
            "IMAGE_TOO_LARGE",
            "SOURCE_BYTE_LIMIT",
            "IMAGE_TIME_LIMIT",
            "IMAGE_MEMORY_LIMIT",
            "STORAGE_FAILED",
            "DECODER_UNAVAILABLE",
        ]).optional(),
        file: z.object({
            key: z.string().describe(
                "Record key in storeId when present, otherwise in this run's default key-value store.",
            ).optional(),
            storeId: z.string().describe(
                "Actual Apify key-value store ID for a named destination.",
            ).optional(),
            contentType: z.enum(["image/jpeg", "image/png", "image/webp"])
                .optional(),
            bytes: z.number().int().min(1).max(8388608).optional(),
            sha256: z.string().optional(),
            width: z.number().int().min(1).optional(),
            height: z.number().int().min(1).optional(),
        }).describe(
            "Validated original bytes. Width and height describe the stored raster before applying orientation metadata.",
        ).optional(),
    })).describe(
        "Download outcomes by original one-based image position. Present only for planned positions on an IMAGE post. Only STORED includes a file reference.",
    ).optional(),
    videoMedia: z.object({
        playback: z.object({
            url: z.string().optional(),
            width: z.number().int().min(1).optional(),
            height: z.number().int().min(1).optional(),
            declaredBytes: z.number().int().min(1).max(9007199254740991)
                .describe(
                    "Source-reported transfer-size estimate in bytes for this playback address. Delivered file bytes are measured separately.",
                ).optional(),
        }).describe(
            "Exact admitted native video.play_addr rendition. H264, download and alternate variants are separate slots.",
        ).optional(),
        minimumListedBitrate: z.object({
            sourceIndex: z.number().int().min(0).max(19).optional(),
            bitRate: z.number().int().min(1).optional(),
            url: z.string().optional(),
        }).describe(
            "Derived from eligible indexed variants with a positive listed bitrate. Ties choose the lowest sourceIndex. This route describes a source declaration.",
        ).optional(),
        download: z.object({
            url: z.string().optional(),
            width: z.number().int().min(1).optional(),
            height: z.number().int().min(1).optional(),
            watermarkRequest: z.any().optional(),
            requestedRatio: z.enum(["540p", "720p", "1080p"]).optional(),
            declaredBytes: z.number().int().min(1).optional(),
        }).describe(
            "Native download route admitted under source permission checks. Width, height and optional declaredBytes are source address declarations. Decoded file dimensions can differ from the source address. requestedRatio and watermarkRequest are literal URL parameters.",
        ).optional(),
        h264: z.object({
            url: z.string().optional(),
            width: z.number().int().min(1).optional(),
            height: z.number().int().min(1).optional(),
            declaredBytes: z.number().int().min(1).max(9007199254740991)
                .describe(
                    "Byte estimate reported by this specific playback address.",
                ).optional(),
        }).optional(),
        h265: z.object({
            url: z.string().optional(),
            width: z.number().int().min(1).optional(),
            height: z.number().int().min(1).optional(),
            declaredBytes: z.number().int().min(1).max(9007199254740991)
                .describe(
                    "Byte estimate reported by this specific playback address.",
                ).optional(),
        }).optional(),
        lowBitrate: z.object({
            url: z.string().optional(),
            width: z.number().int().min(1).optional(),
            height: z.number().int().min(1).optional(),
            declaredBytes: z.number().int().min(1).max(9007199254740991)
                .describe(
                    "Byte estimate reported by this specific playback address.",
                ).optional(),
        }).optional(),
        variants: z.array(z.object({
            sourceIndex: z.number().int().min(0).max(19).optional(),
            bitRate: z.number().int().min(1).optional(),
            gearName: z.string().optional(),
            qualityType: z.number().int().min(0).optional(),
            isH265: z.any().optional(),
            isBytevc1: z.any().optional(),
            format: z.enum(["mp4", "dash"]).optional(),
            fps: z.number().int().min(1).optional(),
            url: z.string().optional(),
            width: z.number().int().min(1).optional(),
            height: z.number().int().min(1).optional(),
            declaredBytes: z.number().int().min(1).max(9007199254740991)
                .describe(
                    "Byte estimate reported by this specific playback address.",
                ).optional(),
        })).describe(
            "Eligible native bit_rate entries in source order. sourceIndex is zero-based. Codec indicators, format and fps are literal values for that source slot. Delivered MP4 attributes require separate file evidence.",
        ).optional(),
        audioVariants: z.array(z.object({
            sourceIndex: z.number().int().min(0).max(19).optional(),
            bitRate: z.number().int().min(1).optional(),
            audioQuality: z.number().int().min(0).optional(),
            format: z.string().optional(),
            quality: z.string().optional(),
            codecType: z.enum(["bytevc1", "bytevc2"]).optional(),
            url: z.string().optional(),
        })).describe(
            "Observed video-associated audio variants. Source indices are zero-based. Format, quality and codec are literal source labels.",
        ).optional(),
        cdnExpiresAtUnixSeconds: z.number().int().min(1000000000).max(
            4294967295,
        ).describe(
            "Native expiry matching a same-slot direct CDN URL in video.play_addr. The exposed playback API URL has no established expiry.",
        ).optional(),
    }).describe(
        "Source-attributed video routes from one native VIDEO observation. Each address reports its own source pixel dimensions and can differ from the parent video or another route. Links may expire or fail to load. Decoded file geometry, format and visual appearance require separate file evidence.",
    ).optional(),
    musicPlaybackUrl: z.string().describe(
        "Observed queryless native music object URL bound to the row's music ID. External access and lifetime are unverified.",
    ).optional(),
    counterAvailability: z.object({
        authorVideoCount: z.enum([
            "POSITIVE_REPORTED",
            "ZERO_UNCONFIRMED",
            "UNRESOLVED",
        ]).optional(),
        authorFollowerCount: z.enum([
            "POSITIVE_REPORTED",
            "ZERO_UNCONFIRMED",
            "UNRESOLVED",
        ]).optional(),
        authorFollowingCount: z.enum([
            "POSITIVE_REPORTED",
            "ZERO_UNCONFIRMED",
            "UNRESOLVED",
        ]).optional(),
        authorTotalFavorited: z.enum([
            "POSITIVE_REPORTED",
            "ZERO_UNCONFIRMED",
            "UNRESOLVED",
        ]).optional(),
        playCount: z.enum([
            "POSITIVE_REPORTED",
            "ZERO_UNCONFIRMED",
            "UNRESOLVED",
        ]).optional(),
        viewCount: z.enum([
            "POSITIVE_REPORTED",
            "ZERO_UNCONFIRMED",
            "UNRESOLVED",
        ]).optional(),
    }).describe("Availability of counters from the search response.")
        .optional(),
    postUrl: z.string().describe(
        "Constructed exact-ID navigation for trusted VIDEO and IMAGE classifications. A matching route can return an HTTP success page while item detail remains unavailable. Omitted for UNKNOWN and CONFLICT.",
    ).optional(),
    searchGeography: z.object({
        name: z.string().optional(),
        nativeName: z.string().optional(),
        level: z.enum(["municipality", "province", "prefecture", "county"])
            .optional(),
        source: z.string().optional(),
        province: z.object({
            code: z.string().optional(),
            name: z.string().optional(),
            nativeName: z.string().optional(),
        }).optional(),
    }).describe(
        "Administrative reference for the exact Search code. The field carries no creator residence, current location or filming location inference.",
    ).optional(),
    searchCityCode: z.string().describe(
        "Literal six-digit native item city slot for source grouping. See searchGeography for validated administrative reference names where available.",
    ).optional(),
    creatorDisclosure: z.object({
        typeCode: z.number().int().min(1).max(9007199254740991).optional(),
        text: z.string().optional(),
    }).describe(
        "Creator declaration text supplied for display by the admitted item's risk_infos. The source type code is opaque. Actual display and content classification have separate evidence.",
    ).optional(),
    downloadRestriction: z.object({
        level: z.number().int().min(1).max(9007199254740991).optional(),
        code: z.number().int().min(1).max(9007199254740991).optional(),
        reason: z.string().optional(),
        message: z.string().optional(),
    }).describe(
        "Same-item video_control.download_info failure context. Codes and message are literal source observations. A reason can coexist with an allow flag or a media URL.",
    ).optional(),
    postPreventDownload: z.boolean().describe(
        "Literal item prevent_download flag, independent of videoPermissions and downloadRestriction.",
    ).optional(),
    searchMatches: z.array(z.object({
        keyword: z.string().optional(),
        keywordIndex: z.number().int().min(0).max(49).optional(),
        sourcePositions: z.array(z.object({
            representation: z.enum([
                "document",
                "search-response",
                "embedded-state",
                "runtime-state",
                "dom-state",
                "rendered-reference",
            ]).optional(),
            sourceSequence: z.number().int().nullable().optional(),
            sourcePosition: z.number().int().nullable().optional(),
        })).optional(),
        sourcePositionsTruncated: z.boolean().optional(),
        sourceCaptureTruncated: z.boolean().optional(),
        sourcePositionsComplete: z.boolean().optional(),
    })).optional(),
    hashtagCommerce: z.array(z.object({
        id: z.string().optional(),
        name: z.string().optional(),
        isCommerce: z.boolean().optional(),
        source: z.enum(["TEXT_EXTRA_TYPE_1"]).optional(),
    })).describe(
        "Literal source commerce annotations joined to each exact public hashtag ID and name, in canonical hashtag order. Both true and false are source observations. Advertising, sponsorship, sales and conversion require separate evidence.",
    ).optional(),
    creatorMix: z.object({
        mixId: z.string().optional(),
        title: z.string().optional(),
        episode: z.number().int().min(1).optional(),
        updatedToEpisode: z.number().int().min(1).optional(),
        source: z.enum(["douyin-native-public-post-detail"]).optional(),
        observedAt: z.string().optional(),
        cover: z.object({
            uri: z.string().optional(),
            width: z.number().int().min(1).optional(),
            height: z.number().int().min(1).optional(),
        }).describe(
            "Optional source cover object key with dimensions when supplied. The key is distinct from a public download URL.",
        ).optional(),
    }).describe(
        "Observed Creator Mix membership for this exact video from public Douyin post detail. An omitted object leaves membership unknown. The updated-to episode is a source ordinal. Mix and native playlet IDs describe separate entities.",
    ).optional(),
    seriesReference: z.object({
        source: z.any().optional(),
        id: z.string().optional(),
    }).describe(
        "First-party series ID from the same Search post and matching author. Use to group posts by the observed series.",
    ).optional(),
    seriesDetails: z.object({
        source: z.any().optional(),
        id: z.string().optional(),
        title: z.string().optional(),
        episode: z.number().int().min(1).optional(),
        episodeCount: z.number().int().min(1).optional(),
        cover: z.any().optional(),
        horizontalCover: z.any().optional(),
    }).describe(
        "Observed same-post series_info joined to the exact creator-bound seriesReference ID. Episode values use the corroborated post ordinal. Counts and cover dimensions are source-reported.",
    ).optional(),
    creatorLiveStatus: z.object({
        source: z.any().optional(),
        statusCode: z.any().optional(),
    }).describe(
        "Literal live-status code from the Search author with the exact UID and scoped UID. Room availability requires separate evidence.",
    ).optional(),
    creatorProfileCertification: z.object({
        source: z.any().optional(),
        observedAt: z.string().optional(),
        enterpriseVerificationLabel: z.string().optional(),
        accountBadge: z.object({
            label: z.string().optional(),
            style: z.any().optional(),
        }).optional(),
    }).describe(
        "Independent public-profile certification with its own observation time. Enterprise verification and the displayed account badge are separate provider fields.",
    ).optional(),
    contentCategoryPath: z.array(z.object({
        id: z.number().int().min(1).optional(),
        name: z.string().optional(),
        level: z.number().int().min(1).max(3).optional(),
    })).describe(
        "Ordered, contiguous native video_tag labels from level 1 through the observed leaf. The path describes the post's source classification.",
    ).optional(),
    contentNotice: z.object({
        source: z.any().optional(),
        kind: z.enum([
            "RISK_OF_IMITATION",
            "HEALTH_INFORMATION_NOTICE",
            "POSSIBLE_AI_CONTENT_NOTICE",
            "AI_CONTENT_NOTICE",
        ]).optional(),
        typeCode: z.any().optional(),
        text: z.string().optional(),
    }).describe(
        "Matched public risk_infos notice with its literal code and text. A notice records the source warning or display label.",
    ).optional(),
    musicDetails: z.object({
        statusCode: z.any().optional(),
        ownerId: z.string().optional(),
        ownerDisplayName: z.string().optional(),
        ownerScopedId: z.string().describe(
            "Scoped identifier for the same sound owner as ownerId.",
        ).optional(),
        ownerNumericHandle: z.string().describe(
            "Numeric value from the native owner_handle slot. Its short-ID semantics are unverified.",
        ).optional(),
        ownerHandle: z.string().describe(
            "Screened native sound-owner handle for the same ownerId and ownerScopedId.",
        ).optional(),
        songId: z.string().optional(),
        songChorus: z.object({
            startMs: z.number().int().min(0).optional(),
            durationMs: z.number().int().min(1).optional(),
        }).optional(),
        beatPatternUrl: z.string().describe(
            "Observed query-free reference to the sound's separate JSON beat-pattern asset.",
        ).optional(),
    }).describe(
        "Literal Search music metadata associated with musicId. The catalog song and its chorus are scoped separately from the post's playable sound.",
    ).optional(),
    musicPlaybackAlternatives: z.array(z.string()).describe(
        "Other admitted HTTPS mirrors of the exact musicPlaybackUrl object from one public music.play_url observation.",
    ).optional(),
    videoPreviewTimelines: z.array(z.object({
        sourceIndex: z.number().int().min(0).max(3).optional(),
        tileWidth: z.number().int().min(1).max(1024).optional(),
        tileHeight: z.number().int().min(1).max(1024).optional(),
        columns: z.number().int().min(1).max(32).optional(),
        rows: z.number().int().min(1).max(32).optional(),
        sampleCount: z.number().int().min(1).max(4096).optional(),
        intervalMs: z.number().int().min(1).max(60000).optional(),
        durationMs: z.number().int().min(1).max(43200000).optional(),
        sheetCount: z.number().int().min(1).max(32).optional(),
    })).describe(
        "Source preview sampling and sheet layout for the current VIDEO. Interval and duration are rounded to milliseconds. Sheet counts describe source inventory. File availability and exact frame timestamps require separate observation.",
    ).optional(),
    videoChapterAbstract: z.string().describe(
        "Screened source chapter abstract from the same public VIDEO and complete canonical chapters. Use for content triage. Authorship, generation method and claims in the text are unverified.",
    ).optional(),
    creatorPublicIdentifier: z.object({
        kind: z.enum(["EDITABLE_HANDLE", "NUMERIC_SHORT_ID"]).optional(),
        value: z.string().describe(
            "Exact identifier text. Numeric short IDs remain strings.",
        ).optional(),
    }).describe(
        "Preferred attributable public creator identifier. The editable handle takes precedence over the numeric short ID. Route support varies by identifier kind.",
    ).optional(),
    creatorDeclarationKind: z.enum([
        "AI_GENERATED_CONTENT",
        "PERSONAL_OPINION",
        "FICTIONAL_DRAMATIZATION",
        "INTERNET_SOURCE",
        "DANGEROUS_BEHAVIOR",
        "MARKETING_PROMOTION",
        "REPOSTED_CONTENT",
    ]).describe(
        "Filterable kind from the exact matched code and text of an explicit creator declaration. showAiCorner is a separate display hint. The declaration reports the creator's statement.",
    ).optional(),
});
/** Tolerant by construction: an item that drifts off the documented
 *  shape still passes as a plain object — validation can NEVER fail a
 *  paid run; the typed branch is the documentation. */
export const zDouyinScraperOutput = z.array(
    zDouyinScraperOutputItem.or(z.record(z.string(), z.unknown())),
);
