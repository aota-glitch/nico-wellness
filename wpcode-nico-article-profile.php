<?php
/**
 * nico article reusable parts.
 *
 * WPCode settings:
 * - Code Type: PHP Snippet
 * - Location: Run Everywhere
 * - Status: Active
 */

add_action( 'init', function () {
	register_post_type(
		'nico_profile',
		array(
			'labels'       => array(
				'name'          => 'プロフィール',
				'singular_name' => 'プロフィール',
				'add_new_item'  => 'プロフィールを追加',
				'edit_item'     => 'プロフィールを編集',
			),
			'public'       => true,
			'show_ui'      => true,
			'show_in_menu' => true,
			'show_in_rest' => true,
			'menu_icon'    => 'dashicons-id',
			'supports'     => array( 'title', 'editor', 'thumbnail', 'custom-fields' ),
			'rewrite'      => array(
				'slug'       => 'profiles',
				'with_front' => false,
			),
		)
	);

	foreach ( nico_profile_meta_fields() as $field_name ) {
		register_post_meta(
			'nico_profile',
			$field_name,
			array(
				'type'              => 'string',
				'single'            => true,
				'show_in_rest'      => true,
				'sanitize_callback' => 'wp_kses_post',
				'auth_callback'     => function () {
					return current_user_can( 'edit_posts' );
				},
			)
		);
	}
} );

add_action( 'acf/init', function () {
	if ( ! function_exists( 'acf_add_local_field_group' ) ) {
		return;
	}

	acf_add_local_field_group(
		array(
			'key'      => 'group_nico_profile',
			'title'    => 'nico プロフィール情報',
			'fields'   => array(
				array(
					'key'           => 'field_nico_profile_kind',
					'label'         => '種別',
					'name'          => 'nico_profile_kind',
					'type'          => 'select',
					'choices'       => array(
						'author'   => '執筆者',
						'reviewer' => '監修者',
					),
					'default_value' => 'reviewer',
					'ui'            => 1,
				),
				array(
					'key'   => 'field_nico_profile_name',
					'label' => '氏名・名称',
					'name'  => 'nico_profile_name',
					'type'  => 'text',
				),
				array(
					'key'   => 'field_nico_profile_role',
					'label' => '肩書き',
					'name'  => 'nico_profile_role',
					'type'  => 'text',
				),
				array(
					'key'   => 'field_nico_profile_description',
					'label' => 'プロフィール文',
					'name'  => 'nico_profile_description',
					'type'  => 'textarea',
					'rows'  => 6,
				),
				array(
					'key'   => 'field_nico_profile_alumni',
					'label' => '出身大学',
					'name'  => 'nico_profile_alumni',
					'type'  => 'text',
				),
				array(
					'key'          => 'field_nico_profile_memberships',
					'label'        => '所属学会',
					'name'         => 'nico_profile_memberships',
					'type'         => 'textarea',
					'instructions' => '1行に1つずつ入力',
					'rows'         => 5,
				),
				array(
					'key'   => 'field_nico_profile_message',
					'label' => '監修者からのメッセージ',
					'name'  => 'nico_profile_message',
					'type'  => 'textarea',
					'rows'  => 4,
				),
				array(
					'key'           => 'field_nico_profile_schema_type',
					'label'         => 'Schema.org type',
					'name'          => 'nico_profile_schema_type',
					'type'          => 'select',
					'choices'       => array(
						'Person'       => 'Person',
						'Organization' => 'Organization',
					),
					'default_value' => 'Person',
					'ui'            => 1,
				),
			),
			'location' => array(
				array(
					array(
						'param'    => 'post_type',
						'operator' => '==',
						'value'    => 'nico_profile',
					),
				),
			),
		)
	);
} );

add_shortcode( 'nico_cta', function () {
	return nico_render_cta();
} );

add_shortcode( 'nico_reviewer', function ( $atts = array() ) {
	$atts = shortcode_atts(
		array(
			'slug' => 'doctor-okumura-takahiro',
		),
		$atts,
		'nico_reviewer'
	);

	$reviewer = nico_get_profile_by_slug( $atts['slug'] );
	if ( ! $reviewer ) {
		return '';
	}

	$reviewer_data = nico_profile_data( $reviewer );

	return nico_render_reviewer_section( $reviewer, $reviewer_data ) . nico_render_article_json_ld( $reviewer, $reviewer_data );
} );

add_filter( 'the_content', function ( $content ) {
	if ( is_admin() || ! is_singular( 'post' ) || ! in_the_loop() || ! is_main_query() ) {
		return $content;
	}

	if ( has_shortcode( $content, 'nico_cta' ) || has_shortcode( $content, 'nico_reviewer' ) ) {
		return $content;
	}

	return $content
		. nico_render_cta()
		. nico_render_reviewer_section_by_slug( 'doctor-okumura-takahiro' )
		. '<p class="nico-article-back"><a href="' . esc_url( home_url( '/article/' ) ) . '">← 記事一覧へ戻る</a></p>';
}, 20 );

add_action( 'wp_head', function () {
	if ( ! is_singular( array( 'post', 'nico_profile' ) ) && ! is_page( 'article' ) ) {
		return;
	}
	?>
	<style>
		:root {
			--nico-mint: #9bc5c5;
			--nico-brown: #a68b73;
			--nico-ink: #332f2c;
			--nico-muted: #6f6861;
			--nico-line: #e6e0d9;
		}

		body.single-post,
		body.single-nico_profile,
		body.page-id-76 {
			color: var(--nico-ink);
		}

		body.single-post {
			background: #fff;
		}

		body.single-post .l-content {
			max-width: 980px;
			margin-right: auto;
			margin-left: auto;
			padding-top: 70px;
		}

		body.single-post .l-mainContent,
		body.single-nico_profile .l-mainContent {
			max-width: 720px;
			margin-right: auto;
			margin-left: auto;
		}

		body.single-nico_profile .l-content {
			max-width: 980px;
			margin-right: auto;
			margin-left: auto;
		}

		body.single-post .l-sidebar,
		body.single-post .p-breadcrumb,
		body.single-post .c-breadcrumb,
		body.single-post .p-articleThumb,
		body.single-post .c-postThumb,
		body.single-post [class*="articleThumb"],
		body.single-post [class*="postThumb"],
		body.single-post .p-toc,
		body.single-post .toc,
		body.single-post [class*="toc"],
		body.single-post [class*="Toc"],
		body.single-post .c-tagList,
		body.single-post .p-termNavigation,
		body.single-post .p-articleFoot,
		body.single-post .p-shareBtns,
		body.single-post .p-articleShare,
		body.single-post .p-snsShare,
		body.single-post .c-shareBtns,
		body.single-post [class*="share"],
		body.single-post [class*="Share"],
		body.single-post [class*="sns"],
		body.single-post [class*="Sns"],
		body.single-post .p-authorBox,
		body.single-post [class*="authorBox"],
		body.single-post [class*="AuthorBox"],
		body.single-post .l-articleBottom,
		body.single-post .p-comments,
		body.single-post .comment-respond,
		body.single-post #comments,
		body.single-post [class*="comment"],
		body.single-post [class*="Comment"],
		body.single-post [id*="comment"],
		body.single-post [id*="Comment"] {
			display: none !important;
		}

		body.single-post .p-articleHead,
		body.single-post .c-pageTitle {
			max-width: 680px;
			margin: 0 auto 42px !important;
			padding: 0 !important;
			border: 0 !important;
			background: transparent !important;
		}

		body.single-post .p-articleHead h1,
		body.single-post .c-pageTitle,
		body.single-post .c-pageTitle__main,
		body.single-post .p-articleHead__title,
		body.single-nico_profile h1 {
			color: var(--nico-ink);
			font-family: "Noto Serif JP", serif;
			font-size: clamp(28px, 3.4vw, 38px);
			font-weight: 500;
			letter-spacing: 0;
			line-height: 1.45;
		}

		body.single-post .p-articleHead h1,
		body.single-post .p-articleHead__title {
			margin: 0 0 18px !important;
		}

		body.single-post .p-articleHead__terms,
		body.single-post .p-articleMetas__termList {
			display: flex;
			flex-wrap: wrap;
			gap: 8px;
			margin: 0 0 18px !important;
			padding: 0 !important;
		}

		body.single-post .p-articleHead__terms a,
		body.single-post .p-articleMetas__termList a,
		body.single-post .c-categoryList__link {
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

		body.single-post .p-articleHead__meta,
		body.single-post .p-articleMetas {
			margin: 0 !important;
			color: var(--nico-muted);
			font-size: 13px;
			line-height: 1.7;
		}

		body.single-post .post_content,
		body.single-nico_profile .post_content {
			font-size: 16px;
			line-height: 2.05;
			letter-spacing: 0;
		}

		body.single-post .post_content {
			max-width: 680px;
			margin-right: auto;
			margin-left: auto;
		}

		body.single-post .post_content > p,
		body.single-nico_profile .post_content > p {
			margin-top: 0;
			margin-bottom: 1.45em;
		}

		body.single-post .post_content h2,
		body.single-nico_profile .post_content h2 {
			margin-top: 3em;
			margin-bottom: 1.25em;
			padding: .12em 0 .12em 18px;
			border: 0;
			border-left: 1px solid var(--nico-mint);
			background: transparent !important;
			color: var(--nico-ink) !important;
			font-family: "Noto Sans JP", sans-serif;
			font-size: clamp(20px, 2.2vw, 24px);
			font-weight: 700;
			line-height: 1.45;
		}

		body.single-post .post_content h3,
		body.single-nico_profile .post_content h3 {
			margin-top: 2.1em;
			margin-bottom: .8em;
			padding-bottom: .55em;
			border-bottom: 1px solid var(--nico-line);
			font-size: clamp(17px, 2vw, 20px);
			line-height: 1.5;
			font-weight: 700;
		}

		body.single-post .post_content table {
			width: 100%;
			border-collapse: collapse;
			margin: 1.8em 0;
			font-size: 14px;
		}

		body.single-post .post_content th,
		body.single-post .post_content td {
			border: 1px solid var(--nico-line);
			padding: 12px 14px;
			vertical-align: top;
		}

		body.single-post .post_content th,
		body.single-post .post_content tr:first-child td {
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

		.nico-reviewer {
			max-width: 680px;
			margin: 62px auto 0;
		}

		.nico-reviewer__title {
			margin: 0 0 12px !important;
			padding: 8px 0 !important;
			border-top: 2px solid #003e52 !important;
			border-bottom: 2px solid #003e52 !important;
			background: transparent !important;
			color: var(--nico-ink);
			font-family: "Noto Sans JP", sans-serif;
			font-size: 20px !important;
			font-weight: 700;
			line-height: 1.4;
		}

		.nico-reviewer-card {
			display: grid;
			grid-template-columns: 150px minmax(0, 1fr);
			gap: 26px;
			align-items: start;
			padding: 24px 28px;
			border: 1px solid var(--nico-brown);
			background: #fff;
		}

		.nico-reviewer-card--no-image {
			grid-template-columns: 1fr;
		}

		.nico-reviewer-card__image {
			width: 136px;
			aspect-ratio: 1;
			border-radius: 999px;
			overflow: hidden;
			background: #f1efeb;
		}

		.nico-reviewer-card__image img {
			display: block;
			width: 100%;
			height: 100%;
			object-fit: cover;
		}

		.nico-reviewer-card__name {
			margin: 0 0 12px;
			color: #171717;
			font-size: clamp(20px, 2.2vw, 24px);
			font-weight: 500;
			line-height: 1.45;
		}

		.nico-reviewer-card__roman {
			margin-left: .45em;
			font-size: .86em;
			font-weight: 400;
		}

		.nico-reviewer-card__heading {
			margin: 14px 0 8px;
			padding-left: 12px;
			border-left: 1px solid var(--nico-mint);
			color: #333;
			font-size: 15px;
			font-weight: 500;
			line-height: 1.5;
		}

		.nico-reviewer-card__body,
		.nico-reviewer-card__meta {
			margin: 0;
			color: #333;
			font-size: 14px;
			line-height: 1.85;
		}

		.nico-reviewer-card__meta {
			margin-top: 10px;
		}

		.nico-reviewer-card__message {
			margin-top: 18px;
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

		body.single-nico_profile .post_content ul {
			padding-left: 1.3em;
		}

		@media (max-width: 760px) {
			body.single-post .l-content {
				padding-top: 70px;
			}

			body.single-post .post_content,
			body.single-nico_profile .post_content {
				max-width: calc(100vw - 40px);
				font-size: 15px;
				line-height: 1.9;
			}

			body.single-post .p-articleHead,
			body.single-post .c-pageTitle,
			.nico-cta,
			.nico-reviewer,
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

			.nico-reviewer-card {
				grid-template-columns: 1fr;
				gap: 18px;
				padding: 22px;
			}

			.nico-reviewer-card__image {
				width: min(172px, 58vw);
			}
		}
	</style>
	<?php
} );

function nico_profile_meta_fields() {
	return array(
		'nico_profile_kind',
		'nico_profile_name',
		'nico_profile_role',
		'nico_profile_description',
		'nico_profile_alumni',
		'nico_profile_memberships',
		'nico_profile_message',
		'nico_profile_schema_type',
	);
}

function nico_render_cta() {
	ob_start();
	?>
	<section class="nico-cta" aria-label="相談・予約">
		<div class="nico-cta__buttons">
			<a class="nico-cta__button nico-cta__button--line" href="https://line.me/R/ti/p/@047sjzak" rel="noopener">LINEで医師に相談する</a>
			<a class="nico-cta__button nico-cta__button--web" href="https://desk.doctorbook-cs.jp/web/81/reservations/add" rel="noopener">WEBから予約する</a>
		</div>
		<p class="nico-cta__tel">03-5422-8241</p>
	</section>
	<?php
	return ob_get_clean();
}

function nico_render_reviewer_section_by_slug( $slug ) {
	$reviewer = nico_get_profile_by_slug( $slug );
	if ( ! $reviewer ) {
		return '';
	}

	$reviewer_data = nico_profile_data( $reviewer );

	return nico_render_reviewer_section( $reviewer, $reviewer_data ) . nico_render_article_json_ld( $reviewer, $reviewer_data );
}

function nico_render_reviewer_section( $post, $data ) {
	$image_url = $data['image_url'];
	$classes   = 'nico-reviewer-card' . ( $image_url ? '' : ' nico-reviewer-card--no-image' );
	$message   = $data['message'] ?: '情報が溢れる時代だからこそ、専門家として患者様に正しい情報を提供し、歯科治療を通じて健康とQOL向上に貢献したいと考えています';

	ob_start();
	?>
	<section class="nico-reviewer" aria-label="この記事の監修者">
		<h2 class="nico-reviewer__title">この記事の監修者</h2>
		<div class="<?php echo esc_attr( $classes ); ?>">
			<?php if ( $image_url ) : ?>
				<figure class="nico-reviewer-card__image">
					<img src="<?php echo esc_url( $image_url ); ?>" alt="<?php echo esc_attr( $data['name'] ); ?>">
				</figure>
			<?php endif; ?>
			<div class="nico-reviewer-card__content">
				<p class="nico-reviewer-card__name">
					<?php echo esc_html( $data['name'] ); ?>
					<?php if ( $data['roman'] ) : ?>
						<span class="nico-reviewer-card__roman">(<?php echo esc_html( $data['roman'] ); ?>)</span>
					<?php endif; ?>
				</p>

				<div class="nico-reviewer-card__heading">略歴</div>
				<p class="nico-reviewer-card__body"><?php echo esc_html( $data['description'] ); ?></p>

				<?php if ( $data['alumni'] ) : ?>
					<p class="nico-reviewer-card__meta">出身大学: <?php echo esc_html( $data['alumni'] ); ?></p>
				<?php endif; ?>
				<?php if ( $data['memberships'] ) : ?>
					<p class="nico-reviewer-card__meta">所属学会: <?php echo esc_html( implode( '、', $data['memberships'] ) ); ?></p>
				<?php endif; ?>

				<div class="nico-reviewer-card__message">
					<div class="nico-reviewer-card__heading">監修者からのメッセージ</div>
					<p class="nico-reviewer-card__body">「<?php echo esc_html( $message ); ?>」</p>
				</div>
			</div>
		</div>
	</section>
	<?php
	return ob_get_clean();
}

function nico_render_article_json_ld( $reviewer, $reviewer_data ) {
	if ( ! is_singular( 'post' ) ) {
		return '';
	}

	$json_ld = array(
		'@context'         => 'https://schema.org',
		'@type'            => 'Article',
		'headline'         => get_the_title(),
		'mainEntityOfPage' => get_permalink(),
		'datePublished'    => get_the_date( 'c' ),
		'dateModified'     => get_the_modified_date( 'c' ),
		'reviewedBy'       => array(
			'@type'       => $reviewer_data['schema_type'],
			'name'        => $reviewer_data['name'],
			'jobTitle'    => $reviewer_data['role'],
			'url'         => get_permalink( $reviewer ),
			'alumniOf'    => $reviewer_data['alumni'] ? array(
				'@type' => 'CollegeOrUniversity',
				'name'  => $reviewer_data['alumni'],
			) : null,
			'affiliation' => array(
				'@type' => array( 'Dentist', 'MedicalClinic' ),
				'name'  => 'nico wellness デンタルクリニック広尾',
				'url'   => home_url( '/' ),
			),
			'memberOf'    => array_map(
				function ( $name ) {
					return array(
						'@type' => 'Organization',
						'name'  => $name,
					);
				},
				$reviewer_data['memberships']
			),
		),
		'publisher'        => array(
			'@type' => array( 'Dentist', 'MedicalClinic' ),
			'name'  => 'nico wellness デンタルクリニック広尾',
			'url'   => home_url( '/' ),
		),
	);

	$json_ld = nico_remove_null_values( $json_ld );

	return '<script type="application/ld+json">' . wp_json_encode( $json_ld, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES ) . '</script>';
}

function nico_get_profile_by_slug( $slug ) {
	$posts = get_posts(
		array(
			'name'           => sanitize_title( $slug ),
			'post_type'      => 'nico_profile',
			'post_status'    => array( 'publish', 'draft', 'private' ),
			'posts_per_page' => 1,
			'no_found_rows'  => true,
		)
	);

	return $posts ? $posts[0] : null;
}

function nico_profile_data( $post ) {
	$memberships = (string) get_post_meta( $post->ID, 'nico_profile_memberships', true );

	return array(
		'name'         => get_post_meta( $post->ID, 'nico_profile_name', true ) ?: get_the_title( $post ),
		'role'         => get_post_meta( $post->ID, 'nico_profile_role', true ),
		'description'  => get_post_meta( $post->ID, 'nico_profile_description', true ) ?: wp_strip_all_tags( $post->post_content ),
		'alumni'       => get_post_meta( $post->ID, 'nico_profile_alumni', true ),
		'memberships'  => array_values( array_filter( array_map( 'trim', preg_split( '/\r\n|\r|\n/', $memberships ) ) ) ),
		'message'      => get_post_meta( $post->ID, 'nico_profile_message', true ),
		'schema_type'  => get_post_meta( $post->ID, 'nico_profile_schema_type', true ) ?: 'Person',
		'image_url'    => get_the_post_thumbnail_url( $post, 'medium_large' ),
		'roman'        => nico_profile_roman_name( $post->post_name ),
	);
}

function nico_profile_roman_name( $slug ) {
	$names = array(
		'doctor-okumura-takahiro' => 'Okumura Takahiro',
		'doctor-sato-taisei'      => 'Sato Taisei',
		'doctor-okano-shuichiro'  => 'Okano Shuichiro',
		'doctor-inoue-keisuke'    => 'Inoue Keisuke',
	);

	return $names[ $slug ] ?? '';
}

function nico_remove_null_values( $value ) {
	if ( is_array( $value ) ) {
		$value = array_map( 'nico_remove_null_values', $value );
		return array_filter(
			$value,
			function ( $item ) {
				return null !== $item && array() !== $item && '' !== $item;
			}
		);
	}

	return $value;
}
