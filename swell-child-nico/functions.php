<?php
/**
 * nico wellness SWELL child theme.
 */

add_action( 'wp_enqueue_scripts', function () {
	wp_enqueue_style( 'swell-parent-style', get_template_directory_uri() . '/style.css', array(), wp_get_theme( 'swell' )->get( 'Version' ) );
	wp_enqueue_style( 'nico-article-shell', get_stylesheet_directory_uri() . '/assets/css/article-shell.css', array( 'swell-parent-style' ), '1.0.0' );
} );

add_action( 'wp_body_open', function () {
	if ( ! nico_should_render_article_shell() ) {
		return;
	}

	get_template_part( 'template-parts/nico-header' );
} );

add_action( 'wp_footer', function () {
	if ( ! nico_should_render_article_shell() ) {
		return;
	}

	get_template_part( 'template-parts/nico-footer' );
} );

function nico_should_render_article_shell() {
	return is_singular( 'post' );
}
