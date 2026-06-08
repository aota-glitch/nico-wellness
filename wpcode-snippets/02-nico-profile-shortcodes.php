<?php
/**
 * nico profile shortcodes.
 *
 * WPCode settings:
 * - Code Type: PHP Snippet
 * - Location: Run Everywhere
 * - Status: Active
 *
 * Shortcodes:
 * [nico_article_profile author="nico-editorial-team" reviewer="doctor-okumura-takahiro"]
 * [nico_reviewer slug="doctor-okumura-takahiro"]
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

add_shortcode( 'nico_article_profile', function ( $atts = array() ) {
	$atts = shortcode_atts(
		array(
			'author'   => 'nico-editorial-team',
			'reviewer' => 'doctor-okumura-takahiro',
		),
		$atts,
		'nico_article_profile'
	);

	$author   = nico_get_profile_by_slug( $atts['author'] );
	$reviewer = nico_get_profile_by_slug( $atts['reviewer'] );

	if ( ! $author || ! $reviewer ) {
		return '';
	}

	$author_data   = nico_profile_data( $author );
	$reviewer_data = nico_profile_data( $reviewer );

	ob_start();
	?>
	<section class="nico-article-profile" aria-label="記事の執筆者・監修者">
		<div class="nico-article-profile__block nico-article-profile__block--author">
			<h2>この記事の執筆者</h2>
			<?php echo nico_render_profile_card( $author, $author_data, '執筆者' ); ?>
		</div>
		<div class="nico-article-profile__block nico-article-profile__block--reviewer">
			<h2>この記事の監修者</h2>
			<?php echo nico_render_profile_card( $reviewer, $reviewer_data, '監修者' ); ?>
		</div>
	</section>
	<?php echo nico_render_article_json_ld( $author, $author_data, $reviewer, $reviewer_data ); ?>
	<?php
	return ob_get_clean();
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

	ob_start();
	?>
	<section class="nico-article-profile" aria-label="この記事の監修者">
		<div class="nico-article-profile__block nico-article-profile__block--reviewer">
			<h2>この記事の監修者</h2>
			<?php echo nico_render_profile_card( $reviewer, $reviewer_data, '監修者' ); ?>
		</div>
	</section>
	<?php echo nico_render_article_json_ld( null, null, $reviewer, $reviewer_data ); ?>
	<?php
	return ob_get_clean();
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

function nico_render_profile_card( $post, $data, $label ) {
	$is_reviewer = '監修者' === $label;
	$image_url   = $data['image_url'];
	$classes     = 'nico-profile-card' . ( $image_url ? '' : ' nico-profile-card--no-image' );
	$message     = $data['message'] ?: '情報が溢れる時代だからこそ、専門家として患者様に正しい情報を提供し、歯科治療を通じて健康とQOL向上に貢献したいと考えています';

	ob_start();
	?>
	<div class="<?php echo esc_attr( $classes ); ?>">
		<?php if ( $image_url ) : ?>
			<figure class="nico-profile-card__image">
				<img src="<?php echo esc_url( $image_url ); ?>" alt="<?php echo esc_attr( $data['name'] ); ?>">
			</figure>
		<?php endif; ?>
		<div class="nico-profile-card__content">
			<p class="nico-profile-card__name">
				<a href="<?php echo esc_url( get_permalink( $post ) ); ?>"><?php echo esc_html( $data['name'] ); ?></a>
				<?php if ( $data['roman'] ) : ?>
					<span class="nico-profile-card__roman">(<?php echo esc_html( $data['roman'] ); ?>)</span>
				<?php endif; ?>
			</p>

			<div class="nico-profile-card__heading"><?php echo $is_reviewer ? '略歴' : esc_html( $label ); ?></div>
			<p class="nico-profile-card__body"><?php echo esc_html( $data['description'] ); ?></p>

			<?php if ( $is_reviewer && $data['alumni'] ) : ?>
				<p class="nico-profile-card__meta">出身大学: <?php echo esc_html( $data['alumni'] ); ?></p>
			<?php endif; ?>
			<?php if ( $is_reviewer && $data['memberships'] ) : ?>
				<p class="nico-profile-card__meta">所属学会: <?php echo esc_html( implode( '、', $data['memberships'] ) ); ?></p>
			<?php endif; ?>

			<?php if ( $is_reviewer ) : ?>
				<div class="nico-profile-card__message">
					<div class="nico-profile-card__heading">監修者からのメッセージ</div>
					<p class="nico-profile-card__body">「<?php echo esc_html( $message ); ?>」</p>
				</div>
			<?php endif; ?>
		</div>
	</div>
	<?php
	return ob_get_clean();
}

function nico_render_article_json_ld( $author, $author_data, $reviewer, $reviewer_data ) {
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
		'publisher'        => array(
			'@type' => array( 'Dentist', 'MedicalClinic' ),
			'name'  => 'nico wellness デンタルクリニック広尾',
			'url'   => home_url( '/' ),
		),
	);

	if ( $author && $author_data ) {
		$json_ld['author'] = array(
			'@type' => $author_data['schema_type'],
			'name'  => $author_data['name'],
			'url'   => get_permalink( $author ),
		);
	}

	if ( $reviewer && $reviewer_data ) {
		$json_ld['reviewedBy'] = array(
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
		);
	}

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
