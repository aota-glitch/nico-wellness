<?php
/**
 * nico article index style.
 *
 * WPCode settings:
 * - Code Type: PHP Snippet
 * - Location: Run Everywhere
 * - Status: Active
 */

add_action( 'wp_head', function () {
	if ( ! is_page( 'article' ) ) {
		return;
	}
	?>
	<style>
		/* nico article index style v1 */
		:root {
			--nico-mint: #9bc5c5;
			--nico-brown: #a68b73;
			--nico-ink: #332f2c;
			--nico-muted: #6f6861;
			--nico-line: #e6e0d9;
		}


		#body_wrap.page-id-76 {
			background: #fff;
		}

		#body_wrap.page-id-76 .p-breadcrumb,
		#body_wrap.page-id-76 .c-breadcrumb,
		#body_wrap.page-id-76 .l-sidebar,
		#body_wrap.page-id-76 .p-toc,
		#body_wrap.page-id-76 .toc,
		#body_wrap.page-id-76 [class*="toc"],
		#body_wrap.page-id-76 [class*="Toc"] {
			display: none !important;
		}

		#body_wrap.page-id-76 .l-content,
		#body_wrap.page-id-76 #content {
			max-width: none !important;
			margin: 0 !important;
			padding: 0 !important;
		}

		#body_wrap.page-id-76 .l-mainContent,
		#body_wrap.page-id-76 #main_content,
		#body_wrap.page-id-76 .l-mainContent__inner {
			max-width: none !important;
			margin: 0 !important;
			padding: 0 !important;
		}

		#body_wrap.page-id-76 .l-topTitleArea {
			display: flex !important;
			align-items: center !important;
			position: relative !important;
			left: 50% !important;
			width: 100vw !important;
			max-width: none !important;
			height: 344px !important;
			min-height: 344px !important;
			margin-top: 0 !important;
			margin-right: 0 !important;
			margin-bottom: 66px !important;
			margin-left: -50vw !important;
			padding: 0 !important;
			transform: none !important;
			background-image: linear-gradient(90deg, rgba(0,0,0,.13), rgba(0,0,0,.02) 48%, rgba(0,0,0,0)), url("http://nico-wellness-com.check-xserver.jp/wp-content/uploads/2026/06/s-5712x4284_v-frms_webp_dec89709-1d40-40d4-9bf7-9f114ff6b50a-1-1.jpg") !important;
			background-position: center center !important;
			background-size: cover !important;
			border: 0 !important;
			border-bottom: 0 !important;
			box-shadow: none !important;
		}

		#body_wrap.page-id-76 .l-topTitleArea__img,
		#body_wrap.page-id-76 .c-filterLayer__img {
			display: none !important;
		}

		#body_wrap.page-id-76 .l-topTitleArea .l-container {
			box-sizing: border-box !important;
			width: min(980px, calc(100vw - 48px)) !important;
			max-width: 980px !important;
			margin: 0 auto !important;
			padding: 0 !important;
		}

		#body_wrap.page-id-76 .l-topTitleArea__body {
			box-sizing: border-box !important;
			width: 100% !important;
			max-width: none !important;
			margin: 0 !important;
			padding-left: max(32px, calc((100vw - 980px) / 2 + 24px)) !important;
			padding-right: 24px !important;
		}

		#body_wrap.page-id-76 .l-topTitleArea__body > .c-pageTitle,
		#body_wrap.page-id-76 .l-topTitleArea__body > h1 {
			display: block !important;
			width: fit-content !important;
			max-width: calc(100vw - 64px) !important;
		}

		#body_wrap.page-id-76 h1,
		#body_wrap.page-id-76 .c-pageTitle__main,
		#body_wrap.page-id-76 .c-postTitle__ttl,
		#body_wrap.page-id-76 .entry-title {
			margin: 0 !important;
			padding: 0 !important;
			border: 0 !important;
			border-bottom: 0 !important;
			box-shadow: none !important;
			background: transparent !important;
			color: #fff !important;
			text-decoration: none !important;
			text-shadow: 0 2px 9px rgba(0,0,0,.28);
			font-family: "Noto Serif JP", "Yu Mincho", "YuMincho", "Hiragino Mincho ProN", "Hiragino Mincho Pro", "Times New Roman", serif !important;
			font-size: clamp(30px, 4vw, 40px) !important;
			font-weight: 400 !important;
			line-height: 1.35 !important;
			letter-spacing: .04em !important;
		}

		#body_wrap.page-id-76 .l-topTitleArea::before,
		#body_wrap.page-id-76 .l-topTitleArea::after,
		#body_wrap.page-id-76 .c-pageTitle::before,
		#body_wrap.page-id-76 .c-pageTitle::after,
		#body_wrap.page-id-76 .p-articleHead::before,
		#body_wrap.page-id-76 .p-articleHead::after,
		#body_wrap.page-id-76 .entry-header::before,
		#body_wrap.page-id-76 .entry-header::after,
		#body_wrap.page-id-76 h1::before,
		#body_wrap.page-id-76 h1::after,
		#body_wrap.page-id-76 .c-pageTitle__main::before,
		#body_wrap.page-id-76 .c-pageTitle__main::after,
		#body_wrap.page-id-76 .c-postTitle__ttl::before,
		#body_wrap.page-id-76 .c-postTitle__ttl::after,
		#body_wrap.page-id-76 .entry-title::before,
		#body_wrap.page-id-76 .entry-title::after {
			display: none !important;
			content: none !important;
		}

		#body_wrap.page-id-76 .post_content {
			width: min(768px, calc(100vw - 48px));
			max-width: 768px;
			margin: 0 auto !important;
			padding: 0 0 92px !important;
			font-size: 15px;
			line-height: 1.8;
		}

		#body_wrap.page-id-76 .post_content > h1:first-child,
		#body_wrap.page-id-76 .post_content > h2:first-child {
			display: none !important;
		}

		#body_wrap.page-id-76 .wp-block-buttons,
		#body_wrap.page-id-76 .is-layout-flex.wp-block-buttons,
		#body_wrap.page-id-76 .post_content > .wp-block-group:first-of-type,
		#body_wrap.page-id-76 .post_content > .wp-block-categories:first-of-type,
		#body_wrap.page-id-76 .post_content > .wp-block-categories-list:first-of-type {
			display: flex !important;
			flex-wrap: wrap;
			gap: 12px !important;
			justify-content: flex-start !important;
			margin: 0 0 32px !important;
			padding: 0 !important;
			list-style: none !important;
		}

		#body_wrap.page-id-76 .wp-block-button,
		#body_wrap.page-id-76 .wp-block-buttons > .wp-block-button,
		#body_wrap.page-id-76 .post_content .cat-item,
		#body_wrap.page-id-76 .post_content .wp-block-categories-list li,
		#body_wrap.page-id-76 .post_content > .wp-block-group:first-of-type > *,
		#body_wrap.page-id-76 .post_content > .wp-block-group:first-of-type > .wp-block-group__inner-container > * {
			display: inline-flex !important;
			width: auto !important;
			margin: 0 !important;
			padding: 0 !important;
			list-style: none !important;
		}

		#body_wrap.page-id-76 .post_content .wp-block-categories,
		#body_wrap.page-id-76 .post_content .wp-block-categories-list {
			display: flex !important;
			flex-wrap: wrap !important;
			gap: 12px !important;
			margin: 0 0 32px !important;
			padding: 0 !important;
			list-style: none !important;
		}

		#body_wrap.page-id-76 .wp-block-button__link,
		#body_wrap.page-id-76 .post_content .cat-item a,
		#body_wrap.page-id-76 .post_content .wp-block-categories a,
		#body_wrap.page-id-76 .post_content .wp-block-categories-list a,
		#body_wrap.page-id-76 .post_content > .wp-block-group:first-of-type a {
			display: inline-flex !important;
			align-items: center;
			justify-content: center;
			min-height: 36px;
			padding: 0 16px !important;
			border: 0 !important;
			border-radius: 6px !important;
			background: #f5f4f2 !important;
			color: #4d4945 !important;
			font-size: 13px !important;
			font-weight: 400 !important;
			line-height: 1.2 !important;
			text-decoration: none !important;
			box-shadow: none !important;
		}

		#body_wrap.page-id-76 .widget_categories > ul > .cat-item > a::before,
		#body_wrap.page-id-76 .widget_categories > ul > .cat-item > a:before,
		#body_wrap.page-id-76 .wp-block-categories-list > li > a::before,
		#body_wrap.page-id-76 .wp-block-categories-list > li > a:before,
		#body_wrap.page-id-76 .cat-item > a::before,
		#body_wrap.page-id-76 .cat-item > a:before {
			display: none !important;
			content: none !important;
		}

		#body_wrap.page-id-76 .wp-block-query,
		#body_wrap.page-id-76 .wp-block-latest-posts,
		#body_wrap.page-id-76 .wp-block-latest-posts__list,
		#body_wrap.page-id-76 .p-postListWrap,
		#body_wrap.page-id-76 .p-postList {
			margin-top: 0 !important;
			width: 100% !important;
			max-width: none !important;
		}

		#body_wrap.page-id-76 .wp-block-post-template,
		#body_wrap.page-id-76 .wp-block-query .wp-block-post-template,
		#body_wrap.page-id-76 .wp-block-query ul,
		#body_wrap.page-id-76 .wp-block-latest-posts,
		#body_wrap.page-id-76 .wp-block-latest-posts__list,
		#body_wrap.page-id-76 .p-postList,
		#body_wrap.page-id-76 .-type-card,
		#body_wrap.page-id-76 .-type-card.p-postList {
			display: grid !important;
			grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
			gap: 42px 34px !important;
			padding: 0 !important;
			list-style: none !important;
		}

		#body_wrap.page-id-76 .wp-block-post,
		#body_wrap.page-id-76 .wp-block-query li,
		#body_wrap.page-id-76 .wp-block-latest-posts li,
		#body_wrap.page-id-76 .wp-block-latest-posts__list li,
		#body_wrap.page-id-76 .p-postList__item {
			width: auto !important;
			max-width: none !important;
			margin: 0 !important;
			padding: 0 !important;
			background: transparent !important;
			border: 0 !important;
			box-shadow: none !important;
		}

		#body_wrap.page-id-76 .wp-block-post-featured-image,
		#body_wrap.page-id-76 .wp-block-latest-posts__featured-image,
		#body_wrap.page-id-76 .p-postList__thumb,
		#body_wrap.page-id-76 .c-postThumb {
			display: block !important;
			overflow: hidden !important;
			aspect-ratio: 1.82 / 1;
			width: 100% !important;
			max-width: none !important;
			margin: 0 0 16px !important;
			border-radius: 6px !important;
			background: #f2f0ed;
			box-shadow: none !important;
		}

		#body_wrap.page-id-76 .wp-block-post-featured-image img,
		#body_wrap.page-id-76 .wp-block-post-featured-image a,
		#body_wrap.page-id-76 .wp-block-latest-posts__featured-image img,
		#body_wrap.page-id-76 .wp-block-latest-posts__featured-image a,
		#body_wrap.page-id-76 .p-postList__thumb img,
		#body_wrap.page-id-76 .p-postList__thumb a,
		#body_wrap.page-id-76 .c-postThumb img {
			display: block !important;
			width: 100% !important;
			height: 100% !important;
			object-fit: cover !important;
		}

		#body_wrap.page-id-76 .wp-block-post-title,
		#body_wrap.page-id-76 .wp-block-latest-posts__post-title,
		#body_wrap.page-id-76 .p-postList__title {
			margin: 0 0 12px !important;
			color: var(--nico-ink) !important;
			font-family: "Noto Sans JP", sans-serif !important;
			font-size: clamp(10px, 1.5vw, 20px) !important;
			font-weight: 700 !important;
			line-height: 1.45 !important;
			letter-spacing: 0 !important;
		}

		#body_wrap.page-id-76 .wp-block-post-title a,
		#body_wrap.page-id-76 .wp-block-latest-posts__post-title,
		#body_wrap.page-id-76 .p-postList__title a {
			color: inherit !important;
			text-decoration: none !important;
		}

		#body_wrap.page-id-76 .wp-block-post-excerpt,
		#body_wrap.page-id-76 .wp-block-post-excerpt__excerpt,
		#body_wrap.page-id-76 .wp-block-latest-posts__post-excerpt,
		#body_wrap.page-id-76 .p-postList__excerpt {
			margin: 0 0 14px !important;
			color: #67615b !important;
			font-size: 13px !important;
			line-height: 1.75 !important;
		}

		#body_wrap.page-id-76 .p-postList__meta,
		#body_wrap.page-id-76 .p-postList__times,
		#body_wrap.page-id-76 .wp-block-post-date,
		#body_wrap.page-id-76 .wp-block-latest-posts__post-date,
		#body_wrap.page-id-76 .wp-block-latest-posts__post-author {
			display: none !important;
		}

		#body_wrap.page-id-76 .c-categoryList,
		#body_wrap.page-id-76 .p-postList__terms,
		#body_wrap.page-id-76 .taxonomy-category {
			display: flex !important;
			flex-wrap: wrap;
			gap: 8px !important;
			margin: 12px 0 0 !important;
			padding: 0 !important;
		}

		#body_wrap.page-id-76 .c-categoryList__link,
		#body_wrap.page-id-76 .p-postList__terms a,
		#body_wrap.page-id-76 .taxonomy-category a {
			display: inline-flex !important;
			align-items: center;
			justify-content: center;
			min-height: 26px;
			padding: 0 10px !important;
			border: 0 !important;
			border-radius: 5px !important;
			background: #f5f4f2 !important;
			color: #4f4a45 !important;
			font-size: 12px !important;
			font-weight: 400 !important;
			line-height: 1.2 !important;
			text-decoration: none !important;
		}

		#body_wrap.page-id-76 .wp-block-post-author,
		#body_wrap.page-id-76 .p-postList__author {
			display: flex !important;
			align-items: center !important;
			gap: 8px !important;
			margin: 0 0 12px !important;
			color: #6f6861 !important;
			font-size: 12px !important;
			line-height: 1.4 !important;
		}

		#body_wrap.page-id-76 .wp-block-post-author__avatar img,
		#body_wrap.page-id-76 .p-postList__author img {
			width: 18px !important;
			height: 18px !important;
			border-radius: 999px !important;
			object-fit: cover !important;
		}

		@media (max-width: 760px) {
			#body_wrap.page-id-76 .l-topTitleArea {
				height: 280px !important;
				min-height: 280px;
				margin-bottom: 48px !important;
				padding-top: 0 !important;
				background-position: center center !important;
			}

			#body_wrap.page-id-76 .l-topTitleArea .l-container,
			#body_wrap.page-id-76 .post_content {
				width: calc(100vw - 40px) !important;
				max-width: calc(100vw - 40px) !important;
			}

			#body_wrap.page-id-76 .l-topTitleArea__body {
				width: 100% !important;
				max-width: none !important;
				margin: 0 !important;
				padding-left: 24px !important;
				padding-right: 24px !important;
			}

			#body_wrap.page-id-76 .l-topTitleArea__body > .c-pageTitle,
			#body_wrap.page-id-76 .l-topTitleArea__body > h1 {
				max-width: calc(100vw - 48px) !important;
			}

			#body_wrap.page-id-76 h1,
			#body_wrap.page-id-76 .c-pageTitle__main,
			#body_wrap.page-id-76 .c-postTitle__ttl,
			#body_wrap.page-id-76 .entry-title {
				font-size: clamp(26px, 6.5vw, 38px) !important;
			}

			#body_wrap.page-id-76 .wp-block-post-title,
			#body_wrap.page-id-76 .wp-block-latest-posts__post-title,
			#body_wrap.page-id-76 .p-postList__title {
				font-size: clamp(15px, 4.2vw, 18px) !important;
			}

			#body_wrap.page-id-76 .wp-block-post-template,
			#body_wrap.page-id-76 .p-postList,
			#body_wrap.page-id-76 .-type-card,
			#body_wrap.page-id-76 .-type-card.p-postList {
				grid-template-columns: 1fr !important;
				gap: 34px !important;
			}
		}
	</style>
	<?php
} );

add_action( 'wp_footer', function () {
	if ( ! is_page( 'article' ) ) {
		return;
	}
	?>
	<script>
		document.addEventListener('DOMContentLoaded', function () {

			var articleIndexRoot = document.querySelector('#body_wrap.page-id-76');
			if (articleIndexRoot) {
				var content = articleIndexRoot.querySelector('.post_content');
				if (content) {
					var headings = content.querySelectorAll('h1, h2');
					for (var i = 0; i < headings.length; i++) {
						if (headings[i].textContent.trim() === '記事一覧') {
							headings[i].remove();
							break;
						}
					}
				}
			}
		});
	</script>
	<?php
} );
