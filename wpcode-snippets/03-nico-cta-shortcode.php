<?php
/**
 * nico CTA shortcode.
 *
 * WPCode settings:
 * - Code Type: PHP Snippet
 * - Location: Run Everywhere
 * - Status: Active
 *
 * Shortcode:
 * [nico_cta]
 */

add_shortcode( 'nico_cta', function () {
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
} );
