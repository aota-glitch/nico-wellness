<?php
/**
 * Article header for nico wellness.
 */
?>
<div class="nico-site-visual" aria-label="nico wellness デンタルクリニック広尾">
	<a class="nico-site-logo" href="<?php echo esc_url( home_url( '/' ) ); ?>">
		<span class="nico-site-logo__mark">nico</span>
		<span class="nico-site-logo__sub">wellness</span>
	</a>
	<nav class="nico-site-nav" aria-label="サイトナビゲーション">
		<div class="nico-site-nav__links">
			<a href="<?php echo esc_url( home_url( '/concept/' ) ); ?>">医院コンセプト</a>
			<a href="<?php echo esc_url( home_url( '/doctor/' ) ); ?>">医師紹介</a>
			<a href="<?php echo esc_url( home_url( '/menu/' ) ); ?>">診療案内</a>
			<a href="<?php echo esc_url( home_url( '/access/' ) ); ?>">診療時間・アクセス</a>
		</div>
		<a class="nico-site-nav__button nico-site-nav__button--line" href="https://line.me/" rel="noopener">LINEで医師に相談する</a>
		<a class="nico-site-nav__button nico-site-nav__button--web" href="<?php echo esc_url( home_url( '/contact/' ) ); ?>">WEBから予約する</a>
	</nav>
</div>
