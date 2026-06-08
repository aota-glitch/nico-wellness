<?php
/**
 * nico article detail style.
 *
 * WPCode settings:
 * - Code Type: PHP Snippet
 * - Location: Run Everywhere
 * - Status: Active
 */

add_action( 'wp_head', function () {
	if ( ! is_singular( array( 'post', 'nico_profile' ) ) ) {
		return;
	}
	?>
	<style>
		/* nico article style v2 */
		:root {
			--nico-mint: #9bc5c5;
			--nico-brown: #a68b73;
			--nico-ink: #332f2c;
			--nico-muted: #6f6861;
			--nico-line: #e6e0d9;
		}

		#body_wrap.single-post,
		#body_wrap.single-nico_profile {
			color: var(--nico-ink);
		}

		#body_wrap.single-post {
			background: #fff;
		}

		#body_wrap.single-post .l-content,
		#body_wrap.single-post #content,
		#body_wrap.single .l-content,
		#body_wrap.single #content {
			max-width: 980px;
			margin-right: auto;
			margin-left: auto;
		}

		#body_wrap.single-post .l-content,
		#body_wrap.single-post #content {
			margin-top: 70px !important;
		}

		#body_wrap.single-post .l-mainContent,
		#body_wrap.single-post #main_content,
		#body_wrap.single .l-mainContent,
		#body_wrap.single #main_content,
		#body_wrap.single-nico_profile .l-mainContent {
			max-width: 720px;
			margin-right: auto;
			margin-left: auto;
		}

		#body_wrap.single-nico_profile .l-content {
			max-width: 980px;
			margin-right: auto;
			margin-left: auto;
		}

		#body_wrap.single-post .l-sidebar,
		#body_wrap.single-post .p-breadcrumb,
		#body_wrap.single-post .c-breadcrumb,
		#body_wrap.single-post .p-termNavigation,
		#body_wrap.single-post .p-articleFoot,
		#body_wrap.single-post .p-shareBtns,
		#body_wrap.single-post .p-articleShare,
		#body_wrap.single-post .p-snsShare,
		#body_wrap.single-post .c-shareBtns,
		#body_wrap.single-post [class*="share"],
		#body_wrap.single-post [class*="Share"],
		#body_wrap.single-post [class*="sns"],
		#body_wrap.single-post [class*="Sns"],
		#body_wrap.single-post .p-authorBox,
		#body_wrap.single-post [class*="authorBox"],
		#body_wrap.single-post [class*="AuthorBox"],
		#body_wrap.single-post .l-articleBottom,
		#body_wrap.single-post .p-comments,
		#body_wrap.single-post .comment-respond,
		#body_wrap.single-post #comments,
		#body_wrap.single-post [class*="comment"],
		#body_wrap.single-post [class*="Comment"],
		#body_wrap.single-post [id*="comment"],
		#body_wrap.single-post [id*="Comment"] {
			display: none !important;
		}

		#body_wrap.single-post .p-toc {
			display: block !important;
			max-width: 680px;
			margin: 34px auto 42px !important;
			padding: 20px 22px !important;
			border: 0 !important;
			border-radius: 6px;
			background: #f5f4f2 !important;
			box-shadow: none !important;
			color: #4f4a45;
		}

		#body_wrap.single-post .p-toc__ttl {
			display: none !important;
		}

		#body_wrap.single-post .p-toc__ttl::before {
			display: none !important;
			content: none !important;
		}

		#body_wrap.single-post .p-toc__list {
			margin: 0 !important;
			padding-left: 0 !important;
			color: #5f5852;
			font-size: 13px !important;
			line-height: 1.75;
		}

		#body_wrap.single-post .p-toc__list li {
			margin-top: .35em !important;
			line-height: inherit;
		}

		#body_wrap.single-post .p-toc__list > li:first-child {
			margin-top: 0 !important;
		}

		#body_wrap.single-post .p-toc__link {
			color: inherit;
			text-decoration: none;
		}

		#body_wrap.single-post .p-toc__childList {
			margin-top: .35em !important;
			padding-left: 1em !important;
		}

		#body_wrap.single-post .nico-article-titleBlock,
		#body_wrap.single-post .l-topTitleArea,
		#body_wrap.single-post .p-articleHead,
		#body_wrap.single-post .c-pageTitle,
		#body_wrap.single-post .p-postTitle,
		#body_wrap.single-post .entry-header,
		#body_wrap.single-post .l-mainContent__inner > .l-topTitleArea,
		#body_wrap.single-post .l-mainContent__inner > .p-articleHead,
		#body_wrap.single-post .l-mainContent__inner > .c-pageTitle,
		#body_wrap.single .l-topTitleArea,
		#body_wrap.single .p-articleHead,
		#body_wrap.single .c-pageTitle,
		#body_wrap.single .p-postTitle,
		#body_wrap.single .entry-header {
			max-width: 680px;
			margin: 0 auto 42px !important;
			padding: 0 !important;
			border: 0 !important;
			background: transparent !important;
		}

		#body_wrap.single-post .nico-article-titleBlock {
			margin-top: 0 !important;
			margin-bottom: 42px !important;
		}

		#body_wrap.single-post .l-topTitleArea .l-container,
		#body_wrap.single .l-topTitleArea .l-container {
			max-width: 680px !important;
			margin: 0 auto !important;
			padding: 0 !important;
		}

		#body_wrap.single-post .c-postTitle,
		#body_wrap.single .c-postTitle {
			display: block !important;
			margin: 0 !important;
			padding: 0 !important;
			border: 0 !important;
			background: transparent !important;
		}

		#body_wrap.single-post .p-articleHead h1,
		#body_wrap.single-post .c-pageTitle,
		#body_wrap.single-post .c-pageTitle__main,
		#body_wrap.single-post .p-articleHead__title,
		#body_wrap.single-post .p-postTitle,
		#body_wrap.single-post .entry-title,
		#body_wrap.single-post h1.c-postTitle,
		#body_wrap.single-post .c-postTitle__ttl,
		#body_wrap.single-post h1.c-pageTitle,
		#body_wrap.single .p-articleHead h1,
		#body_wrap.single .c-pageTitle,
		#body_wrap.single .c-pageTitle__main,
		#body_wrap.single .p-articleHead__title,
		#body_wrap.single .p-postTitle,
		#body_wrap.single .entry-title,
		#body_wrap.single h1.c-postTitle,
		#body_wrap.single .c-postTitle__ttl,
		#body_wrap.single h1.c-pageTitle,
		#body_wrap.single-nico_profile h1 {
			color: var(--nico-ink);
			font-family: "Noto Serif JP", "Yu Mincho", "YuMincho", "Hiragino Mincho ProN", "Hiragino Mincho Pro", "Times New Roman", serif !important;
			font-size: clamp(28px, 3.4vw, 38px) !important;
			font-weight: 700 !important;
			letter-spacing: 0 !important;
			line-height: 1.55 !important;
		}

		#body_wrap.single-post .p-articleHead h1,
		#body_wrap.single-post .p-articleHead__title,
		#body_wrap.single-post .entry-title,
		#body_wrap.single-post h1.c-postTitle,
		#body_wrap.single-post .c-postTitle__ttl,
		#body_wrap.single .p-articleHead h1,
		#body_wrap.single .p-articleHead__title,
		#body_wrap.single .entry-title,
		#body_wrap.single h1.c-postTitle,
		#body_wrap.single .c-postTitle__ttl {
			margin: 0 !important;
		}

		#body_wrap.single-post .c-postTitle__ttl,
		#body_wrap.single .c-postTitle__ttl {
			width: 100% !important;
		}

		#body_wrap.single-post .c-postTitle__date {
			display: none !important;
		}

		#body_wrap.single-post .nico-article-titleBlock > .c-categoryList,
		#body_wrap.single-post .nico-article-titleBlock > .c-categoryList__list,
		#body_wrap.single-post .l-topTitleArea .c-categoryList,
		#body_wrap.single-post .l-topTitleArea .c-categoryList__list,
		#body_wrap.single-post .p-articleHead__terms,
		#body_wrap.single-post .p-articleMetas__termList,
		#body_wrap.single-post .c-categoryList,
		#body_wrap.single-post .c-categoryList__list,
		#body_wrap.single .l-topTitleArea .c-categoryList,
		#body_wrap.single .l-topTitleArea .c-categoryList__list,
		#body_wrap.single .p-articleHead__terms,
		#body_wrap.single .p-articleMetas__termList,
		#body_wrap.single .c-categoryList,
		#body_wrap.single .c-categoryList__list {
			display: flex;
			flex-wrap: wrap;
			gap: 8px;
			margin: 0 0 24px !important;
			padding: 0 !important;
		}

		#body_wrap.single-post .nico-article-titleBlock > .c-categoryList a,
		#body_wrap.single-post .nico-article-titleBlock > .c-categoryList__link,
		#body_wrap.single-post .p-articleHead__terms a,
		#body_wrap.single-post .p-articleMetas__termList a,
		#body_wrap.single-post .c-categoryList__link,
		#body_wrap.single-post .c-categoryList a,
		#body_wrap.single-post .cat-item a,
		#body_wrap.single .p-articleHead__terms a,
		#body_wrap.single .p-articleMetas__termList a,
		#body_wrap.single .c-categoryList__link,
		#body_wrap.single .c-categoryList a,
		#body_wrap.single .cat-item a {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			min-height: 28px;
			padding: 0 12px !important;
			border: 0 !important;
			border-radius: 4px;
			background: #f5f4f2 !important;
			color: #5c554f !important;
			font-size: 13px !important;
			font-weight: 400 !important;
			line-height: 1;
			text-decoration: none;
		}

		#body_wrap.single-post .c-postTimes__posted::before,
		#body_wrap.single-post .c-postTimes__posted:before,
		#body_wrap.single-post .p-articleMetas__termList a::before,
		#body_wrap.single-post .p-articleMetas__termList a:before,
		#body_wrap.single-post .c-categoryList__link::before,
		#body_wrap.single-post .c-categoryList__link:before,
		#body_wrap.single-post .c-categoryList a::before,
		#body_wrap.single-post .c-categoryList a:before,
		#body_wrap.single-post .c-tagList::before,
		#body_wrap.single-post .c-tagList:before {
			display: none !important;
			content: none !important;
		}

		#body_wrap.single-post .p-articleHead__meta,
		#body_wrap.single-post .p-articleMetas,
		#body_wrap.single-post .c-postTimes,
		#body_wrap.single-post .p-articleHead__date,
		#body_wrap.single .p-articleHead__meta,
		#body_wrap.single .p-articleMetas,
		#body_wrap.single .c-postTimes,
		#body_wrap.single .p-articleHead__date {
			margin: 0 !important;
			color: var(--nico-muted);
			font-size: 13px;
			line-height: 1.7;
		}

		#body_wrap.single-post .nico-article-titleBlock > .c-postTimes {
			display: block !important;
			margin-top: 26px !important;
			padding-left: 20px !important;
			border-left: 1px solid #b9cacc !important;
			color: var(--nico-muted) !important;
			font-size: 15px !important;
			line-height: 1.7 !important;
		}

		#body_wrap.single-post .nico-article-titleBlock > .c-postTimes .c-postTimes__posted {
			color: inherit !important;
			font-size: inherit !important;
			line-height: inherit !important;
		}

		#body_wrap.single-post .p-articleMetas.-top:empty {
			display: none !important;
		}

		#body_wrap.single-post .p-articleThumb,
		#body_wrap.single-post .c-postThumb,
		#body_wrap.single-post [class*="articleThumb"],
		#body_wrap.single-post [class*="postThumb"] {
			display: block !important;
			max-width: 680px;
			margin: 0 auto 34px !important;
			padding: 0 !important;
			border: 0 !important;
			background: transparent !important;
		}

		#body_wrap.single-post .p-articleThumb img,
		#body_wrap.single-post .c-postThumb img,
		#body_wrap.single-post [class*="articleThumb"] img,
		#body_wrap.single-post [class*="postThumb"] img {
			display: block;
			width: 100%;
			height: auto;
		}

		#body_wrap.single-post .post_content,
		#body_wrap.single-nico_profile .post_content {
			font-size: 16px;
			line-height: 2.05;
			letter-spacing: 0;
		}

		#body_wrap.single-post .post_content {
			max-width: 680px;
			margin-right: auto;
			margin-left: auto;
		}

		#body_wrap.single-post .post_content > p,
		#body_wrap.single-nico_profile .post_content > p {
			margin-top: 0;
			margin-bottom: 1.45em;
		}

		#body_wrap.single-post .post_content h2,
		#body_wrap.single-nico_profile .post_content h2 {
			margin-top: 3.1em;
			margin-bottom: 1.45em;
			padding: .15em 0 .15em 16px;
			border: 0;
			border-left: 3px solid var(--nico-mint);
			background: transparent !important;
			color: var(--nico-ink) !important;
			font-family: "Noto Sans JP", sans-serif;
			font-size: clamp(20px, 2.2vw, 24px);
			font-weight: 700;
			line-height: 1.45;
		}

		#body_wrap.single-post .post_content h3,
		#body_wrap.single-nico_profile .post_content h3 {
			margin-top: 2.2em;
			margin-bottom: .95em;
			padding: 0 0 .55em;
			border: 0;
			border-bottom: 1px solid var(--nico-line);
			background: transparent !important;
			color: var(--nico-ink) !important;
			font-size: clamp(17px, 2vw, 20px);
			line-height: 1.5;
			font-weight: 700;
		}

		#body_wrap.single-post .post_content h2::before,
		#body_wrap.single-post .post_content h2::after,
		#body_wrap.single-post .post_content h3::before,
		#body_wrap.single-post .post_content h3::after,
		#body_wrap.single-nico_profile .post_content h2::before,
		#body_wrap.single-nico_profile .post_content h2::after,
		#body_wrap.single-nico_profile .post_content h3::before,
		#body_wrap.single-nico_profile .post_content h3::after {
			display: none !important;
			content: none !important;
		}

		#body_wrap.single-post .post_content table {
			width: 100%;
			border-collapse: collapse;
			margin: 1.8em 0;
			font-size: 14px;
		}

		#body_wrap.single-post .post_content th,
		#body_wrap.single-post .post_content td {
			border: 1px solid var(--nico-line);
			padding: 12px 14px;
			vertical-align: top;
		}

		#body_wrap.single-post .post_content th,
		#body_wrap.single-post .post_content tr:first-child td {
			background: #f3f7f7;
			font-weight: 700;
		}

		.nico-cta {
			max-width: 680px;
			margin: 64px auto 56px;
			text-align: center;
		}

		.nico-cta__buttons {
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 28px;
			margin-bottom: 18px;
		}

		.nico-cta__button {
			display: flex;
			align-items: center;
			justify-content: center;
			min-height: 54px;
			border-radius: 999px;
			color: #fff !important;
			font-size: 18px;
			font-weight: 700;
			line-height: 1.2;
			text-decoration: none;
		}

		.nico-cta__button--line {
			background: var(--nico-brown);
		}

		.nico-cta__button--web {
			background: var(--nico-mint);
		}

		.nico-cta__tel {
			margin: 0;
			color: #4c4640;
			font-size: clamp(36px, 5vw, 46px);
			font-weight: 700;
			line-height: 1.1;
			letter-spacing: .03em;
		}

		.nico-article-profile {
			max-width: 680px;
			margin: 62px auto 0;
		}

		.nico-article-profile__block + .nico-article-profile__block {
			margin-top: 34px;
		}

		.nico-article-profile__block > h2 {
			margin: 0 0 16px !important;
			padding: 0 !important;
			border: 0 !important;
			background: transparent !important;
			color: var(--nico-ink);
			font-family: "Noto Sans JP", sans-serif;
			font-size: 18px !important;
			font-weight: 700;
			line-height: 1.55;
		}

		.nico-profile-card {
			display: grid;
			grid-template-columns: 150px minmax(0, 1fr);
			gap: 28px;
			align-items: start;
			padding: 24px 28px 26px;
			border: 1px solid var(--nico-brown);
			background: #fff;
		}

		.nico-profile-card--no-image {
			grid-template-columns: 1fr;
		}

		.nico-profile-card__image {
			width: 136px;
			aspect-ratio: 1;
			border-radius: 999px;
			overflow: hidden;
			background: #f1efeb;
		}

		.nico-profile-card__image img {
			display: block;
			width: 100%;
			height: 100%;
			object-fit: cover;
		}

		.nico-profile-card__name {
			margin: 0 0 10px;
			color: #171717;
			font-size: clamp(20px, 2.2vw, 22px);
			font-weight: 500;
			line-height: 1.45;
		}

		.nico-profile-card__name a {
			color: inherit;
			text-decoration: none;
		}

		.nico-profile-card__roman {
			margin-left: .45em;
			font-size: .86em;
			font-weight: 400;
		}

		.nico-profile-card__heading {
			margin: 12px 0 8px;
			padding-left: 12px;
			border-left: 1px solid var(--nico-mint);
			color: #333;
			font-size: 15px;
			font-weight: 500;
			line-height: 1.5;
		}

		.nico-profile-card__body,
		.nico-profile-card__meta {
			margin: 0;
			color: #333;
			font-size: 13px;
			line-height: 1.8;
		}

		.nico-profile-card__meta {
			margin-top: 10px;
		}

		.nico-profile-card__message {
			margin-top: 18px;
		}

		.nico-access {
			width: min(980px, calc(100vw - 48px));
			margin: 90px 0 0 50%;
			padding: 0 0 48px;
			transform: translateX(-50%);
		}

		.nico-access h2 {
			margin: 0 0 8px !important;
			padding: 0 !important;
			border: 0 !important;
			text-align: center;
			font-family: "Noto Serif JP", serif !important;
			font-size: clamp(34px, 4vw, 50px) !important;
			font-weight: 400 !important;
			letter-spacing: .08em;
		}

		.nico-access__sub {
			text-align: center;
			letter-spacing: .24em;
			font-size: 13px;
			margin: 0 0 28px !important;
			color: #6d6760;
		}

		.nico-access__grid {
			display: grid;
			grid-template-columns: 1fr 1fr;
			gap: 44px;
			align-items: start;
		}

		.nico-access table {
			width: 100%;
			border-collapse: collapse;
			margin: 0 0 18px !important;
			font-size: 14px;
		}

		.nico-access th,
		.nico-access td {
			padding: 12px 10px !important;
			border: 0 !important;
			border-bottom: 1px solid #ddd8d1 !important;
			background: transparent !important;
			text-align: center;
			font-weight: 400 !important;
		}

		.nico-access th:first-child,
		.nico-access td:first-child {
			text-align: left;
			color: #6a625b;
		}

		.nico-access__closed {
			margin: 0 0 24px !important;
			font-size: 14px;
			color: #6a625b;
		}

		.nico-access__buttons {
			display: flex;
			gap: 14px;
			margin: 26px 0 18px;
		}

		.nico-access__button {
			flex: 1;
			text-align: center;
			border-radius: 999px;
			padding: 14px 18px;
			color: #fff !important;
			text-decoration: none;
			font-weight: 700;
			font-size: 14px;
			line-height: 1.2;
		}

		.nico-access__button--line {
			background: var(--nico-brown);
		}

		.nico-access__button--web {
			background: var(--nico-mint);
		}

		.nico-access__tel {
			text-align: center;
			font-size: 32px;
			font-weight: 700;
			color: #4c4640;
			line-height: 1.2;
		}

		.nico-access__map {
			border-radius: 8px;
			overflow: hidden;
			background: #eee;
			min-height: 220px;
		}

		.nico-access__map iframe {
			width: 100%;
			height: 260px;
			border: 0;
			display: block;
		}

		.nico-access__address {
			font-size: 14px;
			line-height: 1.9;
			color: #5e5852;
			margin-top: 18px !important;
		}

		.nico-article-back {
			max-width: 680px;
			margin: 58px auto 0 !important;
			font-size: 13px;
		}

		.nico-article-back a {
			color: var(--nico-ink);
			text-decoration: none;
		}

		#body_wrap.single-nico_profile .post_content ul {
			padding-left: 1.3em;
		}

		@media (max-width: 760px) {
			#body_wrap.single-post .l-content,
			#body_wrap.single-post #content,
			#body_wrap.single .l-content,
			#body_wrap.single #content {
				margin-top: 70px !important;
			}

			#body_wrap.single-post .post_content,
			#body_wrap.single-nico_profile .post_content {
				max-width: calc(100vw - 40px);
				font-size: 15px;
				line-height: 1.9;
			}

			#body_wrap.single-post .l-topTitleArea,
			#body_wrap.single-post .nico-article-titleBlock,
			#body_wrap.single-post .p-articleHead,
			#body_wrap.single-post .c-pageTitle,
			#body_wrap.single-post .p-postTitle,
			#body_wrap.single-post .entry-header,
			#body_wrap.single-post .p-articleThumb,
			#body_wrap.single-post .c-postThumb,
			#body_wrap.single-post [class*="articleThumb"],
			#body_wrap.single-post [class*="postThumb"],
			#body_wrap.single .l-topTitleArea,
			#body_wrap.single .p-articleHead,
			#body_wrap.single .c-pageTitle,
			#body_wrap.single .p-postTitle,
			#body_wrap.single .entry-header,
			.nico-cta,
			.nico-article-profile,
			.nico-article-back {
				max-width: calc(100vw - 40px);
			}

			.nico-cta__buttons {
				grid-template-columns: 1fr;
				gap: 14px;
			}

			.nico-cta__button {
				min-height: 48px;
				font-size: 16px;
			}

			.nico-profile-card {
				grid-template-columns: 1fr;
				gap: 18px;
				padding: 22px;
			}

			.nico-profile-card__image {
				width: min(172px, 58vw);
			}

			.nico-access {
				width: calc(100vw - 40px);
				margin-top: 70px;
			}

			.nico-access__grid {
				grid-template-columns: 1fr;
				gap: 30px;
			}

			.nico-access__buttons {
				flex-direction: column;
			}

			.nico-access__tel {
				font-size: 26px;
			}
		}
	</style>
	<?php
} );

add_action( 'wp_footer', function () {
	if ( ! is_singular( 'post' ) ) {
		return;
	}
	?>
	<script>
		document.addEventListener('DOMContentLoaded', function () {
			var root = document.querySelector('#body_wrap.single-post');
			if (!root) {
				return;
			}

			var titleBlock = root.querySelector('.p-articleHead.c-postTitle, .l-topTitleArea, .p-articleHead, .entry-header');
			var metaBlock = root.querySelector('.p-articleMetas.-top, .p-articleMetas');
			var categoryBlock = metaBlock ? metaBlock.querySelector('.c-categoryList') : null;
			var timeBlock = metaBlock ? metaBlock.querySelector('.c-postTimes') : null;
			var thumbBlock = root.querySelector('.p-articleThumb, .c-postThumb, [class*="articleThumb"], [class*="postThumb"]');

			if (!titleBlock || !thumbBlock || !thumbBlock.parentNode) {
				return;
			}

			var cluster = root.querySelector('.nico-article-titleBlock');
			if (!cluster) {
				cluster = document.createElement('div');
				cluster.className = 'nico-article-titleBlock';
			}

			if (categoryBlock) {
				cluster.appendChild(categoryBlock);
			}

			cluster.appendChild(titleBlock);

			if (timeBlock) {
				cluster.appendChild(timeBlock);
			}

			thumbBlock.parentNode.insertBefore(cluster, thumbBlock.nextSibling);

			if (metaBlock && !metaBlock.textContent.trim()) {
				metaBlock.remove();
			}
		});
	</script>
	<?php
} );
