import { z } from "zod";

/**
 * Output documentation for the FeedRows answers, mirrored from
 * https://feedrows.com/openapi.json (2026-12-30). It documents and never
 * gates: every field is optional and nullable, every object is loose, and
 * every level also accepts any record, so a change at FeedRows cannot fail a
 * paid run.
 */
const zRecord = z.record(z.string(), z.unknown());

/** The envelope as the caller sees it: the account fields of `meta`
 *  (credits_charged, credits_left) are taken out in provider.ts. */
export const zAnswer = <T extends z.ZodType>(data: T) =>
    z.looseObject({
        ok: z.boolean().optional(),
        data: data.optional(),
        next_cursor: z.string().nullable().optional().describe(
            "Send it back as `cursor` for the next page; null on the last.",
        ),
        meta: z.looseObject({
            request_id: z.string().optional(),
        }).optional(),
    }).or(zRecord);

const zFacebookMedia = z.looseObject({
    type: z.string().nullable().optional().describe("photo, video, ..."),
    url: z.string().nullable().optional(),
    thumbnailUrl: z.string().nullable().optional(),
    altText: z.string().nullable().optional(),
}).or(zRecord);

const zFacebookSharedPost = z.looseObject({
    text: z.string().nullable().optional(),
    url: z.string().nullable().optional(),
    authorId: z.string().nullable().optional(),
    authorName: z.string().nullable().optional(),
}).or(zRecord);

const zFacebookVideo = z.looseObject({
    videoId: z.string().nullable().optional(),
    url: z.string().nullable().optional(),
    thumbnailUrl: z.string().nullable().optional(),
    durationSeconds: z.number().nullable().optional(),
    playCount: z.number().nullable().optional(),
    viewCount: z.number().nullable().optional(),
    width: z.number().nullable().optional(),
    height: z.number().nullable().optional(),
}).or(zRecord);

const zFacebookSearchPost = z.looseObject({
    postId: z.string().nullable().optional(),
    url: z.string().nullable().optional(),
    text: z.string().nullable().optional(),
    createdAt: z.string().nullable().optional(),
    timestamp: z.number().nullable().optional().describe("Unix seconds."),
    reactionsCount: z.number().nullable().optional(),
    commentsCount: z.number().nullable().optional(),
    sharesCount: z.number().nullable().optional(),
    media: z.array(zFacebookMedia).nullable().optional(),
    sharedPost: zFacebookSharedPost.nullable().optional(),
    linkTitle: z.string().nullable().optional().describe(
        "The title of a shared link.",
    ),
    video: zFacebookVideo.nullable().optional(),
    authorId: z.string().nullable().optional(),
    authorName: z.string().nullable().optional(),
    authorUrl: z.string().nullable().optional(),
    authorPictureUrl: z.string().nullable().optional(),
    group: z.looseObject({
        id: z.string().nullable().optional(),
        name: z.string().nullable().optional(),
        url: z.string().nullable().optional(),
    }).or(zRecord).nullable().optional().describe(
        "The public group the post was published in; null for a post on a " +
            "profile or page.",
    ),
    position: z.number().nullable().optional().describe(
        "Its place in the search's results, from 1.",
    ),
    textMatchesQuery: z.boolean().nullable().optional().describe(
        "Whether the post's text holds every word searched.",
    ),
    scrapedAt: z.string().nullable().optional(),
}).or(zRecord);

export const zFacebookPostSearchPage = z.looseObject({
    query: z.string().nullable().optional(),
    sort: z.string().nullable().optional(),
    items: z.array(zFacebookSearchPost).nullable().optional(),
}).or(zRecord);

const zFacebookPageSearchResult = z.looseObject({
    facebookId: z.string().nullable().optional().describe(
        "The numeric profile id.",
    ),
    name: z.string().nullable().optional(),
    username: z.string().nullable().optional().describe(
        "The username in the page's link, when it has one.",
    ),
    url: z.string().nullable().optional(),
    isVerified: z.boolean().nullable().optional(),
    profilePictureUrl: z.string().nullable().optional(),
    position: z.number().nullable().optional().describe(
        "Its place in the search's results, from 1.",
    ),
    scrapedAt: z.string().nullable().optional(),
}).or(zRecord);

export const zFacebookPageSearchPage = z.looseObject({
    query: z.string().nullable().optional(),
    items: z.array(zFacebookPageSearchResult).nullable().optional(),
}).or(zRecord);

const zFacebookAdImage = z.looseObject({
    originalUrl: z.string().nullable().optional().describe(
        "The full-size image.",
    ),
    resizedUrl: z.string().nullable().optional().describe(
        "The image resized for the Ad Library's cards (about 600 px).",
    ),
}).or(zRecord);

const zFacebookAdVideo = z.looseObject({
    hdUrl: z.string().nullable().optional(),
    sdUrl: z.string().nullable().optional(),
    previewImageUrl: z.string().nullable().optional(),
}).or(zRecord);

const zFacebookAdCard = z.looseObject({
    title: z.string().nullable().optional(),
    body: z.string().nullable().optional(),
    caption: z.string().nullable().optional(),
    linkUrl: z.string().nullable().optional(),
    linkDescription: z.string().nullable().optional(),
    ctaText: z.string().nullable().optional(),
    ctaType: z.string().nullable().optional(),
    originalImageUrl: z.string().nullable().optional(),
    resizedImageUrl: z.string().nullable().optional(),
    videoHdUrl: z.string().nullable().optional(),
    videoSdUrl: z.string().nullable().optional(),
    videoPreviewImageUrl: z.string().nullable().optional(),
}).or(zRecord);

const zFacebookAdBrandedContent = z.looseObject({
    pageId: z.string().nullable().optional(),
    pageName: z.string().nullable().optional(),
    pageUrl: z.string().nullable().optional(),
}).or(zRecord);

const zFacebookAdRange = z.looseObject({
    text: z.string().nullable().optional(),
    lowerBound: z.number().nullable().optional(),
    upperBound: z.number().nullable().optional(),
}).or(zRecord);

const zFacebookAd = z.looseObject({
    adArchiveId: z.string().nullable().optional().describe(
        "The ad's Ad Library id.",
    ),
    adId: z.string().nullable().optional().describe(
        "Facebook's own ad id, when shown (rarely).",
    ),
    url: z.string().nullable().optional().describe("The ad in the Ad Library."),
    pageId: z.string().nullable().optional().describe(
        "The advertiser page's id.",
    ),
    pageName: z.string().nullable().optional(),
    pageUrl: z.string().nullable().optional(),
    pageProfilePictureUrl: z.string().nullable().optional(),
    pageLikeCount: z.number().nullable().optional(),
    pageCategories: z.array(z.string()).nullable().optional(),
    pageIsDeleted: z.boolean().nullable().optional(),
    isActive: z.boolean().nullable().optional().describe(
        "The ad is running now.",
    ),
    startDate: z.string().nullable().optional().describe(
        "The first day shown.",
    ),
    endDate: z.string().nullable().optional().describe(
        "The last day shown; for an active ad, the latest day it was seen " +
            "running.",
    ),
    publisherPlatforms: z.array(z.string()).nullable().optional().describe(
        "facebook, instagram, messenger, audience_network, threads, " +
            "whatsapp, ...",
    ),
    displayFormat: z.string().nullable().optional().describe(
        "IMAGE, VIDEO, CAROUSEL, DCO (dynamic creative), DPA (catalog ad), " +
            "...",
    ),
    body: z.string().nullable().optional().describe("The ad text."),
    title: z.string().nullable().optional().describe("The headline."),
    caption: z.string().nullable().optional().describe("The display link."),
    linkUrl: z.string().nullable().optional().describe("Where the ad leads."),
    linkDescription: z.string().nullable().optional(),
    ctaText: z.string().nullable().optional().describe(
        "The call-to-action button (`Shop now`).",
    ),
    ctaType: z.string().nullable().optional().describe(
        "The same as a type (`SHOP_NOW`).",
    ),
    images: z.array(zFacebookAdImage).nullable().optional(),
    videos: z.array(zFacebookAdVideo).nullable().optional(),
    cards: z.array(zFacebookAdCard).nullable().optional(),
    extraTexts: z.array(z.string()).nullable().optional().describe(
        "More text variants of a dynamic-creative ad.",
    ),
    extraLinks: z.array(z.string()).nullable().optional(),
    extraImages: z.array(zFacebookAdImage).nullable().optional(),
    brandedContent: zFacebookAdBrandedContent.nullable().optional(),
    collationId: z.string().nullable().optional().describe(
        "The group of ads sharing this creative.",
    ),
    collationCount: z.number().nullable().optional().describe(
        "How many ads that group has.",
    ),
    categories: z.array(z.string()).nullable().optional().describe(
        "UNKNOWN, POLITICAL, HOUSING, EMPLOYMENT, CREDIT.",
    ),
    byline: z.string().nullable().optional().describe(
        'The "Paid for by" line of political and issue ads.',
    ),
    disclaimerLabel: z.string().nullable().optional(),
    spend: zFacebookAdRange.nullable().optional(),
    currency: z.string().nullable().optional().describe(
        "The currency of `spend`.",
    ),
    impressions: zFacebookAdRange.nullable().optional(),
    reachEstimate: zFacebookAdRange.nullable().optional(),
    targetedOrReachedCountries: z.array(z.string()).nullable().optional(),
    containsSensitiveContent: z.boolean().nullable().optional(),
    containsDigitallyCreatedMedia: z.boolean().nullable().optional(),
    stateMediaLabel: z.string().nullable().optional(),
    gatedType: z.string().nullable().optional(),
    hideDataStatus: z.string().nullable().optional(),
    isAaaEligible: z.boolean().nullable().optional().describe(
        "The ad carries EU transparency data.",
    ),
    scrapedAt: z.string().nullable().optional(),
}).or(zRecord);

export const zFacebookAdsPage = z.looseObject({
    pageId: z.string().nullable().optional().describe(
        "For a search by advertiser page: the page's id.",
    ),
    items: z.array(zFacebookAd).nullable().optional(),
}).or(zRecord);

const zAdlibraryGooglePlatformImpressions = z.looseObject({
    platform: z.string().nullable().optional().describe(
        "SEARCH, YOUTUBE, SHOPPING, MAPS or PLAY.",
    ),
    impressionsLow: z.number().nullable().optional(),
    impressionsHigh: z.number().nullable().optional(),
}).or(zRecord);

const zAdlibraryGoogleRegion = z.looseObject({
    code: z.string().nullable().optional().describe("Two-letter country code."),
    name: z.string().nullable().optional(),
    firstShown: z.string().nullable().optional().describe(
        "First day shown in this country (published for EU countries).",
    ),
    lastShown: z.string().nullable().optional(),
    impressionsLow: z.number().nullable().optional().describe(
        "Times shown in this country, as a range (published for EU " +
            "countries).",
    ),
    impressionsHigh: z.number().nullable().optional(),
    platforms: z.array(zAdlibraryGooglePlatformImpressions).nullable()
        .optional(),
}).or(zRecord);

const zAdlibraryGoogleEuReach = z.looseObject({
    impressionsLow: z.number().nullable().optional(),
    impressionsHigh: z.number().nullable().optional(),
    firstShown: z.string().nullable().optional(),
    lastShown: z.string().nullable().optional(),
    platforms: z.array(zAdlibraryGooglePlatformImpressions).nullable()
        .optional(),
}).or(zRecord);

const zAdlibraryGoogleAudienceSelection = z.looseObject({
    demographics: z.string().nullable().optional().describe(
        "included, excluded, included_and_excluded or not_used.",
    ),
    locations: z.string().nullable().optional().describe(
        "included, excluded, included_and_excluded or not_used.",
    ),
    contextualSignals: z.string().nullable().optional().describe(
        "included, excluded, included_and_excluded or not_used.",
    ),
    customerLists: z.string().nullable().optional().describe(
        "included, excluded, included_and_excluded or not_used.",
    ),
    topicsOfInterest: z.string().nullable().optional().describe(
        "included, excluded, included_and_excluded or not_used.",
    ),
}).or(zRecord);

const zAdlibraryGoogleVariation = z.looseObject({
    imageUrl: z.string().nullable().optional(),
    imageWidth: z.number().nullable().optional(),
    imageHeight: z.number().nullable().optional(),
    previewUrl: z.string().nullable().optional().describe(
        "The link that draws this version of the ad.",
    ),
}).or(zRecord);

const zAdlibraryGoogleAd = z.looseObject({
    adId: z.string().nullable().optional().describe(
        "The ad id: CR followed by 20 digits.",
    ),
    adUrl: z.string().nullable().optional(),
    advertiserId: z.string().nullable().optional().describe(
        "The advertiser id: AR followed by 20 digits.",
    ),
    advertiserName: z.string().nullable().optional(),
    advertiserLegalName: z.string().nullable().optional(),
    advertiserLocation: z.string().nullable().optional().describe(
        "The advertiser's country, a two-letter code.",
    ),
    advertiserVerified: z.boolean().nullable().optional(),
    advertiserUrl: z.string().nullable().optional(),
    format: z.string().nullable().optional().describe("TEXT, IMAGE or VIDEO."),
    firstShown: z.string().nullable().optional(),
    lastShown: z.string().nullable().optional(),
    daysShown: z.number().nullable().optional(),
    imageUrl: z.string().nullable().optional(),
    imageWidth: z.number().nullable().optional(),
    imageHeight: z.number().nullable().optional(),
    previewUrl: z.string().nullable().optional(),
    videoId: z.string().nullable().optional().describe(
        "The YouTube video id of a video ad.",
    ),
    videoUrl: z.string().nullable().optional(),
    headline: z.string().nullable().optional(),
    longHeadline: z.string().nullable().optional(),
    description: z.string().nullable().optional(),
    callToAction: z.string().nullable().optional(),
    businessName: z.string().nullable().optional(),
    displayUrl: z.string().nullable().optional(),
    landingUrl: z.string().nullable().optional(),
    productTitle: z.string().nullable().optional().describe(
        "Shopping ads: the product.",
    ),
    productPrice: z.string().nullable().optional(),
    previewKind: z.string().nullable().optional().describe(
        "What the ad's preview is: display, video, shopping, local, " +
            "search, app or image.",
    ),
    previewTexts: z.array(z.string()).nullable().optional().describe(
        "The texts of the ad's preview.",
    ),
    previewImageUrls: z.array(z.string()).nullable().optional().describe(
        "The images of the ad's preview.",
    ),
    platforms: z.array(z.string()).nullable().optional().describe(
        "Where the ad was shown: SEARCH, YOUTUBE, SHOPPING, MAPS, PLAY.",
    ),
    regionsShown: z.array(zAdlibraryGoogleRegion).nullable().optional(),
    euReach: zAdlibraryGoogleEuReach.nullable().optional(),
    audienceSelection: zAdlibraryGoogleAudienceSelection.nullable().optional(),
    topic: z.string().nullable().optional(),
    topicSource: z.string().nullable().optional().describe(
        "Who set the topic: advertiser or google.",
    ),
    variationCount: z.number().nullable().optional(),
    variations: z.array(zAdlibraryGoogleVariation).nullable().optional(),
    hasDetails: z.boolean().nullable().optional(),
    region: z.string().nullable().optional().describe(
        "The region the ad was looked up for (`anywhere`, or a two-letter " +
            "code).",
    ),
}).or(zRecord);

const zAdlibraryTiktokAd = z.looseObject({
    adId: z.string().nullable().optional(),
    adUrl: z.string().nullable().optional().describe(
        "The ad's page in TikTok's Creative Center.",
    ),
    adText: z.string().nullable().optional().describe("The ad's caption."),
    brandName: z.string().nullable().optional(),
    industry: z.string().nullable().optional(),
    subIndustry: z.string().nullable().optional(),
    industryId: z.string().nullable().optional(),
    objective: z.string().nullable().optional().describe(
        "The campaign objective.",
    ),
    likes: z.number().nullable().optional(),
    ctrTopPercent: z.number().nullable().optional().describe(
        "Where the ad ranks by click-through rate among the top ads (5: in " +
            "the top 5%).",
    ),
    budget: z.string().nullable().optional().describe(
        "The budget level TikTok shows: low, medium or high.",
    ),
    videoUrl: z.string().nullable().optional(),
    videoUrls: zRecord.nullable().optional().describe(
        'Every quality TikTok offers: `{ "720p": url }`.',
    ),
    coverUrl: z.string().nullable().optional(),
    mediaExpiresAt: z.string().nullable().optional().describe(
        "When the video and cover links stop working (ISO 8601).",
    ),
    videoId: z.string().nullable().optional(),
    durationSeconds: z.number().nullable().optional(),
    width: z.number().nullable().optional(),
    height: z.number().nullable().optional(),
    country: z.string().nullable().optional().describe(
        "The country whose top ads it was found in.",
    ),
    countryName: z.string().nullable().optional(),
    periodDays: z.number().nullable().optional().describe(
        "The period (days) the top ads were ranked over.",
    ),
    hasDetails: z.boolean().nullable().optional(),
    landingPage: z.string().nullable().optional(),
    comments: z.number().nullable().optional(),
    shares: z.number().nullable().optional(),
    countries: z.array(z.string()).nullable().optional().describe(
        "Every country the ad ran in (with details).",
    ),
    keywords: z.array(z.string()).nullable().optional().describe(
        "Search keywords TikTok lists for the ad.",
    ),
    objectives: z.array(z.string()).nullable().optional(),
    patternLabels: z.array(z.string()).nullable().optional().describe(
        "Creative patterns TikTok tags the ad with.",
    ),
    source: z.string().nullable().optional(),
    hasVoiceOver: z.boolean().nullable().optional(),
    highlightText: z.string().nullable().optional(),
}).or(zRecord);

const zAdlibraryAd = z.looseObject({
    platform: z.string().nullable().optional().describe(
        "The ad library the ad comes from.",
    ),
    adId: z.string().nullable().optional().describe(
        "The ad's id in its library.",
    ),
    adUrl: z.string().nullable().optional().describe(
        "The ad's page in its library.",
    ),
    advertiserId: z.string().nullable().optional().describe(
        "The advertiser's id in the library (Google's advertiser id); null " +
            "where the library has none.",
    ),
    advertiserName: z.string().nullable().optional(),
    advertiserUrl: z.string().nullable().optional().describe(
        "The advertiser's page in the Ads Transparency Center (Google).",
    ),
    format: z.string().nullable().optional().describe(
        "text, image or video (Google); video (TikTok).",
    ),
    text: z.string().nullable().optional().describe(
        "The ad's main text: its description (Google) or caption (TikTok).",
    ),
    headline: z.string().nullable().optional(),
    callToAction: z.string().nullable().optional(),
    landingUrl: z.string().nullable().optional().describe(
        "Where a click on the ad leads, when the library shows it.",
    ),
    imageUrls: z.array(z.string()).nullable().optional().describe(
        "The ad's images (for a video: its cover).",
    ),
    videoUrls: z.array(z.string()).nullable().optional().describe(
        "The ad's videos.",
    ),
    firstShown: z.string().nullable().optional().describe(
        "First day shown, when the library says: a date-time (Google).",
    ),
    lastShown: z.string().nullable().optional().describe(
        "When the ad was last shown, when the library says.",
    ),
    countries: z.array(z.string()).nullable().optional().describe(
        "Two-letter codes of the countries the ad was shown in, where the " +
            "library lists them.",
    ),
    hasDetails: z.boolean().nullable().optional().describe(
        "Whether the ad's own page was read (the single-ad endpoints): " +
            "countries, reach, targeting and the full creative.",
    ),
    scrapedAt: z.string().nullable().optional().describe(
        "When the ad was read (ISO 8601).",
    ),
    google: zAdlibraryGoogleAd.nullable().optional(),
    tiktok: zAdlibraryTiktokAd.nullable().optional(),
}).or(zRecord);

export const zAdlibraryGoogleAdsPage = z.looseObject({
    advertiser: z.looseObject({
        advertiserId: z.string().nullable().optional(),
        name: z.string().nullable().optional(),
        advertiserUrl: z.string().nullable().optional(),
    }).or(zRecord).nullable().optional().describe(
        "The advertiser searched (null for a website search).",
    ),
    domain: z.string().nullable().optional().describe(
        "The website searched (null for an advertiser search).",
    ),
    region: z.string().nullable().optional(),
    totalLow: z.number().nullable().optional().describe(
        "Google's approximate count of every ad the search matches.",
    ),
    totalHigh: z.number().nullable().optional(),
    items: z.array(zAdlibraryAd).nullable().optional(),
}).or(zRecord);

const zJobsSalary = z.looseObject({
    text: z.string().nullable().optional().describe(
        "The pay as the site writes it.",
    ),
    min: z.number().nullable().optional(),
    max: z.number().nullable().optional(),
    currency: z.string().nullable().optional().describe(
        "ISO 4217 code (USD, EUR, INR, …).",
    ),
    period: z.string().nullable().optional().describe("The pay period."),
}).or(zRecord);

const zJobsNaukriData = z.looseObject({
    companyId: z.string().nullable().optional(),
    companyRating: z.number().nullable().optional().describe("Out of 5."),
    companyReviewsCount: z.number().nullable().optional(),
    experience: z.string().nullable().optional().describe(
        'As Naukri shows it ("2-5 Yrs").',
    ),
    experienceMin: z.number().nullable().optional(),
    experienceMax: z.number().nullable().optional(),
    salaryDisclosed: z.boolean().nullable().optional(),
    salaryVariablePercent: z.number().nullable().optional(),
    locations: z.array(z.string()).nullable().optional(),
    workMode: z.string().nullable().optional(),
    skills: z.array(z.string()).nullable().optional(),
    postedAgo: z.string().nullable().optional(),
    isWalkIn: z.boolean().nullable().optional(),
    isTopCompany: z.boolean().nullable().optional(),
    appliesOnCompanySite: z.boolean().nullable().optional(),
}).or(zRecord);

const zJobsNaukriJobListed = z.looseObject({
    id: z.string().nullable().optional().describe(
        "Unique across sites: `indeed:<key>`, `naukri:<id>`, or " +
            "`<platform>:<board>:<id>` for a career site.",
    ),
    source: z.string().nullable().optional(),
    sourceId: z.string().nullable().optional().describe(
        "The job's own id on its site.",
    ),
    title: z.string().nullable().optional(),
    company: z.string().nullable().optional(),
    companyUrl: z.string().nullable().optional().describe(
        "The company's page on the job site (for a career site: its job " +
            "board).",
    ),
    companyLogo: z.string().nullable().optional(),
    location: z.string().nullable().optional().describe(
        "Where the job is, as the site writes it.",
    ),
    country: z.string().nullable().optional().describe(
        "ISO 3166-1 alpha-2 code, when the site says it.",
    ),
    remote: z.boolean().nullable().optional().describe(
        "True for a fully remote job, false for one in a place, null when " +
            "the site does not say.",
    ),
    workplaceType: z.string().nullable().optional(),
    employmentType: z.string().nullable().optional().describe(
        "Full-time, Part-time, Contract, Internship…, as the site labels " +
            "it.",
    ),
    salary: zJobsSalary.nullable().optional(),
    postedAt: z.string().nullable().optional().describe(
        "When the job was posted: an ISO 8601 date, or date and time.",
    ),
    url: z.string().nullable().optional().describe("The job's public page."),
    applyUrl: z.string().nullable().optional().describe(
        "Where to apply, when the site shows it.",
    ),
    description: z.string().nullable().optional().describe(
        "The description as plain text: the whole text, or the short " +
            "snippet a search list shows (see descriptionFull).",
    ),
    descriptionFull: z.boolean().nullable().optional().describe(
        "True when `description` is the whole description; false for a " +
            "snippet or none (the job endpoint has it all).",
    ),
    descriptionHtml: z.string().nullable().optional().describe(
        "The description as the site formats it (HTML), on the job " +
            "endpoints; null in search lists.",
    ),
    sourceData: zJobsNaukriData.nullable().optional(),
}).or(zRecord);

export const zJobsNaukriSearchPage = z.looseObject({
    search: z.looseObject({
        keywords: z.string().nullable().optional(),
        location: z.string().nullable().optional(),
        filters: zRecord.nullable().optional(),
    }).or(zRecord).nullable().optional(),
    page: z.number().nullable().optional(),
    total: z.number().nullable().optional().describe("Jobs found in all."),
    items: z.array(zJobsNaukriJobListed).nullable().optional(),
}).or(zRecord);

const zJobsIndeedData = z.looseObject({
    normalizedTitle: z.string().nullable().optional(),
    companyId: z.string().nullable().optional(),
    companyRating: z.number().nullable().optional().describe("Out of 5."),
    companyReviewCount: z.number().nullable().optional(),
    city: z.string().nullable().optional(),
    state: z.string().nullable().optional(),
    postalCode: z.string().nullable().optional(),
    latitude: z.number().nullable().optional(),
    longitude: z.number().nullable().optional(),
    jobTypes: z.array(z.string()).nullable().optional(),
    salaryIsEstimate: z.boolean().nullable().optional().describe(
        "True when the pay is Indeed's estimate, not the employer's.",
    ),
    benefits: z.array(z.string()).nullable().optional(),
    additionalCompensation: z.array(z.string()).nullable().optional(),
    schedule: z.array(z.string()).nullable().optional(),
    seniorityLevel: z.string().nullable().optional(),
    occupations: z.array(z.string()).nullable().optional(),
    attributes: z.array(z.string()).nullable().optional().describe(
        "Indeed's other tags for the job (skills, settings, requirements).",
    ),
    dateOnIndeed: z.string().nullable().optional(),
    isExpired: z.boolean().nullable().optional(),
    expiresAt: z.string().nullable().optional(),
    applyType: z.string().nullable().optional(),
    employerJobUrl: z.string().nullable().optional().describe(
        "The job on the employer's own site.",
    ),
    isUrgentHire: z.boolean().nullable().optional(),
    isHighVolumeHiring: z.boolean().nullable().optional(),
    referenceNumber: z.string().nullable().optional(),
    language: z.string().nullable().optional(),
    companyWebsite: z.string().nullable().optional(),
    companyIndustry: z.string().nullable().optional(),
    companySize: z.string().nullable().optional(),
    companyRevenue: z.string().nullable().optional(),
    companyHeadquarters: z.string().nullable().optional(),
    companyDescription: z.string().nullable().optional(),
}).or(zRecord);

const zJobsIndeedJob = z.looseObject({
    id: z.string().nullable().optional().describe(
        "Unique across sites: `indeed:<key>`, `naukri:<id>`, or " +
            "`<platform>:<board>:<id>` for a career site.",
    ),
    source: z.string().nullable().optional(),
    sourceId: z.string().nullable().optional().describe(
        "The job's own id on its site.",
    ),
    title: z.string().nullable().optional(),
    company: z.string().nullable().optional(),
    companyUrl: z.string().nullable().optional().describe(
        "The company's page on the job site (for a career site: its job " +
            "board).",
    ),
    companyLogo: z.string().nullable().optional(),
    location: z.string().nullable().optional().describe(
        "Where the job is, as the site writes it.",
    ),
    country: z.string().nullable().optional().describe(
        "ISO 3166-1 alpha-2 code, when the site says it.",
    ),
    remote: z.boolean().nullable().optional().describe(
        "True for a fully remote job, false for one in a place, null when " +
            "the site does not say.",
    ),
    workplaceType: z.string().nullable().optional(),
    employmentType: z.string().nullable().optional().describe(
        "Full-time, Part-time, Contract, Internship…, as the site labels " +
            "it.",
    ),
    salary: zJobsSalary.nullable().optional(),
    postedAt: z.string().nullable().optional().describe(
        "When the job was posted: an ISO 8601 date, or date and time.",
    ),
    url: z.string().nullable().optional().describe("The job's public page."),
    applyUrl: z.string().nullable().optional().describe(
        "Where to apply, when the site shows it.",
    ),
    description: z.string().nullable().optional().describe(
        "The description as plain text: the whole text, or the short " +
            "snippet a search list shows (see descriptionFull).",
    ),
    descriptionFull: z.boolean().nullable().optional().describe(
        "True when `description` is the whole description; false for a " +
            "snippet or none (the job endpoint has it all).",
    ),
    descriptionHtml: z.string().nullable().optional().describe(
        "The description as the site formats it (HTML), on the job " +
            "endpoints; null in search lists.",
    ),
    sourceData: zJobsIndeedData.nullable().optional(),
}).or(zRecord);

export const zJobsIndeedSearchPage = z.looseObject({
    search: z.looseObject({
        keywords: z.string().nullable().optional(),
        location: z.string().nullable().optional(),
        country: z.string().nullable().optional(),
        radius: z.number().nullable().optional(),
        sort: z.string().nullable().optional(),
        postedWithinHours: z.number().nullable().optional(),
    }).or(zRecord).nullable().optional(),
    items: z.array(zJobsIndeedJob).nullable().optional(),
}).or(zRecord);

export const zInstagramReelsSearchPage = z.looseObject({
    items: z.array(
        z.looseObject({
            shortcode: z.string().nullable().optional().describe(
                "The code in its link.",
            ),
            url: z.string().nullable().optional().describe("Its link."),
            username: z.string().nullable().optional().describe(
                "The username, without @.",
            ),
            verified: z.boolean().nullable().optional().describe(
                "Whether the account has a verified badge.",
            ),
            caption: z.string().nullable().optional().describe("The caption."),
            hashtags: z.array(z.string()).nullable().optional().describe(
                "Hashtags in the caption, without #.",
            ),
            mentions: z.array(z.string()).nullable().optional().describe(
                "Accounts named in the caption, without @.",
            ),
            thumbnail: z.string().nullable().optional().describe(
                "A small picture.",
            ),
            likes: z.number().nullable().optional().describe("Likes."),
            comments: z.number().nullable().optional().describe(
                "Number of comments.",
            ),
            durationSeconds: z.number().nullable().optional().describe(
                "Length in seconds; null when it is no video.",
            ),
            createdAt: z.string().nullable().optional().describe(
                "When it was published, ISO 8601, UTC.",
            ),
            productType: z.string().nullable().optional().describe(
                "`clips` for a reel.",
            ),
            paidPartnership: z.unknown().nullable().optional().describe(
                "Whether it is marked as a paid partnership; null when Instagram " +
                    "does not say.",
            ),
            locationId: z.string().nullable().optional().describe(
                "Instagram's number of the place.",
            ),
            locationName: z.string().nullable().optional().describe(
                "The place named on the reel.",
            ),
            locationLat: z.number().nullable().optional().describe(
                "Latitude of the place.",
            ),
            locationLng: z.number().nullable().optional().describe(
                "Longitude of the place.",
            ),
        }).or(zRecord),
    ).nullable().optional(),
}).or(zRecord);

const zAmazonRankedProduct = z.looseObject({
    rank: z.number().nullable().optional().describe("The rank."),
    asin: z.string().nullable().optional().describe("The ASIN."),
    title: z.string().nullable().optional().describe("The title."),
    byline: z.string().nullable().optional().describe(
        "The author (books), or the maker.",
    ),
    format: z.string().nullable().optional().describe(
        "The format, e.g. Hardcover.",
    ),
    url: z.string().nullable().optional().describe("The product's link."),
    price: z.number().nullable().optional().describe(
        "The price, in the store's currency.",
    ),
    currency: z.string().nullable().optional().describe(
        "ISO 4217 currency code.",
    ),
    offers: z.string().nullable().optional().describe(
        'The offers line shown instead of a price, e.g. "3 offers from ' +
            '$141.55".',
    ),
    rating: z.number().nullable().optional().describe(
        "Average rating, 1 to 5.",
    ),
    reviewsCount: z.number().nullable().optional().describe("Ratings counted."),
    image: z.string().nullable().optional().describe("The image."),
    salesRank: z.number().nullable().optional().describe(
        "Movers & Shakers: the sales rank now.",
    ),
    salesRankBefore: z.number().nullable().optional().describe(
        "Movers & Shakers: the sales rank 24 hours earlier.",
    ),
    salesRankChange: z.number().nullable().optional().describe(
        "Movers & Shakers: the change, in percent.",
    ),
}).or(zRecord);

const zAmazonCategory = z.looseObject({
    name: z.string().nullable().optional().describe("The category's name."),
    category: z.string().nullable().optional().describe(
        "The value to pass as `category`.",
    ),
    url: z.string().nullable().optional().describe("Its Best Sellers page."),
}).or(zRecord);

export const zAmazonListPage = z.looseObject({
    listType: z.string().nullable().optional().describe(
        "bestsellers, new-releases, movers-and-shakers, most-wished-for or " +
            "gift-ideas.",
    ),
    listName: z.string().nullable().optional().describe(
        'The list\'s heading, e.g. "Best Sellers in Electronics".',
    ),
    country: z.string().nullable().optional().describe(
        "The store's country code.",
    ),
    marketplace: z.string().nullable().optional().describe(
        "The store's domain.",
    ),
    category: z.string().nullable().optional().describe(
        "The list's category (null for all departments).",
    ),
    categoryPath: z.array(z.string()).nullable().optional().describe(
        "The path down to the category, the department first.",
    ),
    categoryId: z.string().nullable().optional().describe(
        "The category's number (null for a department's own list).",
    ),
    department: z.string().nullable().optional().describe(
        "The department as the list's address names it.",
    ),
    page: z.number().nullable().optional().describe(
        "This page's number: 1 for ranks 1 to 50, 2 for 51 to 100.",
    ),
    products: z.array(zAmazonRankedProduct).nullable().optional(),
    subcategories: z.array(zAmazonCategory).nullable().optional().describe(
        "The categories one level below, each with the `category` value to " +
            "read its list.",
    ),
    note: z.string().nullable().optional().describe(
        "What the page says instead of an empty list.",
    ),
    deliveryLocation: z.string().nullable().optional().describe(
        "The delivery address the prices, stock and delivery are for, e.g. " +
            '"10001 New York" (null when Amazon does not say).',
    ),
}).or(zRecord);
