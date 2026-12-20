# PRINT LAYOUT VALIDATION

The synthetic QA flow renders four student papers, four keys, four schemes and four model responses. Each final PDF has one A4 page. An earlier print pass left the last model alternative on a separate page. Reduced paragraph spacing and keeping paired answers together fixed it for these samples.

The test loads each DOCX through docx-preview, compares its whitespace-normalized text against every document block and captures images for inspection. Poppler rasterizes PDFs for visual review. This does not certify native Word layout. Long prompts, large font sizes and scripts missing from the host need separate proofing.
