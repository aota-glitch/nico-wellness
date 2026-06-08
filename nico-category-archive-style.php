<?php
/**
 * nico category archive style.
 *
 * WPCode settings:
 * - Code Type: PHP Snippet
 * - Location: Run Everywhere
 * - Status: Active
 */

add_action( 'wp_head', function () {
	if ( ! is_category() ) {
		return;
	}
	?>
	<style>
		/* nico category archive style v1 */
		#body_wrap.archive.category {
			background: #fff;
			color: #332f2c;
		}

		#body_wrap.archive.category .l-sidebar,
		#body_wrap.archive.category .p-breadcrumb,
		#body_wrap.archive.category .c-breadcrumb {
			display: none !important;
		}

		#body_wrap.archive.category .l-content,
		#body_wrap.archive.category #content {
			max-width: none !important;
			margin: 0 !important;
			padding: 0 !important;
		}

		#body_wrap.archive.category .l-mainContent,
		#body_wrap.archive.category #main_content,
		#body_wrap.archive.category .l-mainContent__inner {
			max-width: none !important;
			margin: 0 !important;
			padding: 0 !important;
		}

		#body_wrap.archive.category .c-pageTitle {
			display: flex !important;
			align-items: center !important;
			position: relative !important;
			left: 50% !important;
			width: 100vw !important;
			max-width: none !important;
			height: 344px !important;
			min-height: 344px !important;
			margin: 0 0 66px -50vw !important;
			padding: 0 24px !important;
			border: 0 !important;
			background-image: linear-gradient(90deg, rgba(0,0,0,.13), rgba(0,0,0,.02) 48%, rgba(0,0,0,0)), url("https://nico-wellness.com/wp-content/uploads/2026/06/s-5712x4284_v-frms_webp_dec89709-1d40-40d4-9bf7-9f114ff6b50a-1-1.jpg") !important;
			background-position: center center !important;
			background-size: cover !important;
			box-shadow: none !important;
			color: #fff !important;
			font-family: "Noto Serif JP", "Yu Mincho", "YuMincho", "Hiragino Mincho ProN", serif !important;
			font-size: clamp(30px, 4vw, 42px) !important;
			font-weight: 400 !important;
			line-height: 1.35 !important;
			letter-spacing: .04em !important;
			text-shadow: 0 2px 9px rgba(0,0,0,.28);
		}

		#body_wrap.archive.category .c-pageTitle::before,
		#body_wrap.archive.category .c-pageTitle::after {
			display: none !important;
			content: none !important;
		}

		#body_wrap.archive.category .c-pageTitle__inner {
			display: block !important;
			box-sizing: border-box !important;
			width: min(980px, calc(100vw - 48px)) !important;
			max-width: 980px !important;
			margin: 0 auto !important;
			padding-left: max(32px, calc((100vw - 980px) / 2 + 24px)) !important;
			padding-right: 24px !important;
		}

		#body_wrap.archive.category .c-pageTitle__subTitle {
			display: none !important;
		}

		#body_wrap.archive.category .p-termContent,
		#body_wrap.archive.category .p-postListTabBody {
			width: min(768px, calc(100vw - 48px)) !important;
			margin: 0 auto !important;
			padding: 0 !important;
		}

		#body_wrap.archive.category .p-postList {
			display: grid !important;
			grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
			gap: 42px 34px !important;
			margin: 0 !important;
			padding: 0 !important;
			list-style: none !important;
		}

		#body_wrap.archive.category .p-postList__item {
			width: auto !important;
			margin: 0 !important;
			padding: 0 !important;
			border: 0 !important;
			background: transparent !important;
			box-shadow: none !important;
		}

		#body_wrap.archive.category .p-postList__link {
			display: block !important;
			color: inherit !important;
			text-decoration: none !important;
			border-radius: 8px !important;
			background: #fff !important;
			box-shadow: none !important;
		}

		#body_wrap.archive.category .p-postList__thumb,
		#body_wrap.archive.category .c-postThumb {
			display: block !important;
			overflow: hidden !important;
			aspect-ratio: 1.82 / 1;
			width: 100% !important;
			max-width: none !important;
			margin: 0 0 16px !important;
			border-radius: 6px !important;
			background: #f2f0ed !important;
			box-shadow: none !important;
		}

		#body_wrap.archive.category .p-postList__thumb img,
		#body_wrap.archive.category .c-postThumb img {
			display: block !important;
			width: 100% !important;
			height: 100% !important;
			object-fit: cover !important;
		}

		#body_wrap.archive.category .p-postList__body {
			padding: 0 !important;
		}

		#body_wrap.archive.category .p-postList__title {
			margin: 0 0 12px !important;
			color: #332f2c !important;
			font-family: "Noto Sans JP", sans-serif !important;
			font-size: clamp(15px, 1.5vw, 20px) !important;
			font-weight: 700 !important;
			line-height: 1.45 !important;
			letter-spacing: 0 !important;
		}

		#body_wrap.archive.category .p-postList__excerpt {
			margin: 0 0 14px !important;
			color: #67615b !important;
			font-size: 13px !important;
			line-height: 1.75 !important;
		}

		#body_wrap.archive.category .p-postList__meta,
		#body_wrap.archive.category .p-postList__times {
			display: none !important;
		}

		#body_wrap.archive.category .c-categoryList,
		#body_wrap.archive.category .p-postList__terms,
		#body_wrap.archive.category .taxonomy-category {
			display: flex !important;
			flex-wrap: wrap !important;
			gap: 8px !important;
			margin: 0 0 32px !important;
			padding: 0 !important;
			list-style: none !important;
		}

		#body_wrap.archive.category .c-categoryList__link,
		#body_wrap.archive.category .p-postList__terms a,
		#body_wrap.archive.category .taxonomy-category a,
		#body_wrap.archive.category .c-postThumb__cat {
			display: inline-flex !important;
			align-items: center !important;
			justify-content: center !important;
			min-height: 28px !important;
			padding: 0 12px !important;
			border: 0 !important;
			border-radius: 5px !important;
			background: #a68b73 !important;
			color: #fff !important;
			font-size: 12px !important;
			font-weight: 400 !important;
			line-height: 1.2 !important;
			text-decoration: none !important;
		}

		#body_wrap.archive.category .p-postList__author {
			display: flex !important;
			align-items: center !important;
			justify-content: flex-end !important;
			gap: 8px !important;
			margin: 0 !important;
			color: #8a827a !important;
			font-size: 12px !important;
			line-height: 1.4 !important;
		}

		@media (max-width: 760px) {
			#body_wrap.archive.category .l-content,
			#body_wrap.archive.category #content {
				margin: 0 !important;
				padding: 0 !important;
			}

			#body_wrap.archive.category .c-pageTitle {
				height: 280px !important;
				min-height: 280px !important;
				margin-bottom: 48px !important;
				font-size: clamp(26px, 6.5vw, 38px) !important;
			}

			#body_wrap.archive.category .c-pageTitle__inner {
				width: calc(100vw - 40px) !important;
				max-width: calc(100vw - 40px) !important;
				padding-left: 24px !important;
				padding-right: 24px !important;
			}

			#body_wrap.archive.category .p-termContent,
			#body_wrap.archive.category .p-postListTabBody {
				width: calc(100vw - 40px) !important;
				max-width: calc(100vw - 40px) !important;
			}

			#body_wrap.archive.category .p-postList {
				grid-template-columns: 1fr !important;
				gap: 34px !important;
			}

			#body_wrap.archive.category .p-postList__title {
				font-size: clamp(15px, 3.7vw, 18px) !important;
			}
		}
	</style>
	<?php
} );
