package mmo.zoo
{
   import flash.display.DisplayObject;
   import flash.display.MovieClip;
   import flash.display.Shape;
   import flash.display.SimpleButton;
   import flash.geom.Rectangle;

   /**
    * REBUILT catalog/zoohandbook1's page: the 动物园手册 (book201113, the zoo's btnZooBook)
    * on its art, without its 珍藏 row (动物珍藏, 收获珍藏, 拿走珍藏, 珍藏兑换 and their tab: the
    * 2013 zoo has no 珍藏, its materials no 珍藏品) and without 观看教学动画 (zoo/zoores_9's
    * tutorial, which teaches the 珍藏 and fodder from 道具).
    */
   public class ZooHandBook1_1 extends MovieClip
   {
      public var btnMovie:SimpleButton;

      /** The 珍藏 row in the page's coordinates: right of the 获得幼仔 box, under the 养殖 row. */
      private static const ROW:Rectangle = new Rectangle(290, 219.5, 540, 119);

      public function ZooHandBook1_1()
      {
         super();
         stop();
         if (btnMovie != null) btnMovie.visible = false;
         var n:int = numChildren;
         for (var i:int = 0; i < n; i++)
         {
            var d:DisplayObject = getChildAt(i);
            var b:Rectangle = d.getBounds(this);
            if (b.left < ROW.left || !b.intersects(ROW)) continue;
            if (b.top >= ROW.top - 1 && b.bottom <= ROW.bottom + 1)
            {
               d.visible = false;
               continue;
            }
            // Drawn across it (the boxes of both rows, the icons' shape): what lies outside it.
            var m:Shape = new Shape();
            m.graphics.beginFill(0);
            if (b.top < ROW.top) m.graphics.drawRect(b.left, b.top, b.width, ROW.top - b.top);
            if (b.bottom > ROW.bottom) m.graphics.drawRect(b.left, ROW.bottom, b.width, b.bottom - ROW.bottom);
            m.graphics.endFill();
            addChild(m);
            d.mask = m;
         }
      }
   }
}
