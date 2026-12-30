package in.sangam.player;
import android.app.Activity;
import android.app.AlertDialog;
import android.provider.Settings;
import android.view.*;
import android.widget.*;
import android.graphics.*;
import android.graphics.drawable.GradientDrawable;
import android.text.TextUtils;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.os.Build;
import android.view.WindowInsets;
import android.widget.FrameLayout;
import android.webkit.*;
import java.io.*;
import java.util.*;

public class MainActivity extends Activity {
    ValueCallback<Uri[]> callback;
    WebView web;
    public void onCreate(Bundle b){
        super.onCreate(b);
        web=new WebView(this);
        // Size the WebView to the usable area so fixed CSS controls stay inside it.
        FrameLayout frame=new FrameLayout(this);
        frame.addView(web, new FrameLayout.LayoutParams(-1,-1));
        if(Build.VERSION.SDK_INT>=30){
            getWindow().setDecorFitsSystemWindows(false);
            frame.setOnApplyWindowInsetsListener((v,w)->{
                int types=WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout()
                        | WindowInsets.Type.ime();
                android.graphics.Insets safe=w.getInsets(types);
                v.setPadding(safe.left,safe.top,safe.right,safe.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(frame);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setMediaPlaybackRequiresUserGesture(false);
        web.setWebViewClient(new WebViewClient(){
            public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return true;}
            public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
                Uri url=r.getUrl();
                if(!"appassets.androidplatform.net".equals(url.getHost()))return null;
                try{
                    String path=url.getPath().substring(1);
                    String ext=path.substring(path.lastIndexOf('.')+1);
                    String type=MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);
                    if(ext.equals("js"))type="application/javascript";
                    if(ext.equals("svg"))type="image/svg+xml";
                    InputStream data=getAssets().open(path);
                    int size=data.available();
                    Map<String,String> headers=new HashMap<>();
                    headers.put("Accept-Ranges","bytes");
                    String range=r.getRequestHeaders().get("Range");
                    if(range!=null && range.matches("bytes=[0-9]+-.*")){
                        int start=Integer.parseInt(range.substring(6,range.indexOf('-')));
                        if(start<size && data.skip(start)==start){
                            headers.put("Content-Range","bytes "+start+"-"+(size-1)+"/"+size);
                            headers.put("Content-Length",""+(size-start));
                            return new WebResourceResponse(type,null,206,"Partial Content",headers,data);
                        }
                    }
                    headers.put("Content-Length",""+size);
                    return new WebResourceResponse(type,null,200,"OK",headers,data);
                }catch(Exception e){return null;}
            }
        });
        web.setWebChromeClient(new WebChromeClient(){
            public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> cb,FileChooserParams params){
                if(callback!=null)callback.onReceiveValue(null);
                callback=cb;
                Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("audio/*").addCategory(Intent.CATEGORY_OPENABLE);
                i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE,true);
                startActivityForResult(i,1);
                return true;
            }
        });
        web.addJavascriptInterface(new IslandBridge(),"SangamIsland");
        web.loadUrl("https://appassets.androidplatform.net/index.html");
    }
    protected void onActivityResult(int code,int result,Intent data){
        if(callback==null)return;
        ArrayList<Uri> files=new ArrayList<>();
        if(result==RESULT_OK && data!=null){
            if(data.getClipData()!=null){
                for(int j=0;j<data.getClipData().getItemCount();j++)files.add(data.getClipData().getItemAt(j).getUri());
            }else if(data.getData()!=null)files.add(data.getData());
        }
        callback.onReceiveValue(files.toArray(new Uri[0]));
        callback=null;
    }

    private boolean away, requesting, playing, expanded, dismissed;
    private String title="", artist="";
    private int artwork=4;
    private IslandWindow island;
    private TextView label, subLabel;
    private ImageButton transport;

    private WaveView wave;
    private boolean enabled(){
        return getPreferences(MODE_PRIVATE).getBoolean("island",false) && Settings.canDrawOverlays(this);
    }
    private void enable(boolean on){
        getPreferences(MODE_PRIVATE).edit().putBoolean("island",on).apply();
        if(!on) hideIsland();
        web.evaluateJavascript("window.dispatchEvent(new Event('islandchange'))",null);
    }
    public final class IslandBridge {
        @JavascriptInterface public boolean active(){return enabled();}
        @JavascriptInterface public void settings(){
            runOnUiThread(()->{if(!away&&!isFinishing()&&!isDestroyed())configureIsland();});
        }
        @JavascriptInterface public void playback(String track,String performer,boolean running,int cover){
            runOnUiThread(()->{
                if(isDestroyed())return;
                title=track;
                artist=performer;
                artwork=Math.max(0,Math.min(4,cover));
                playing=running;
                if(away && !dismissed && !requesting && enabled() && (running||island!=null))showIsland();
            });
        }
    }
    private void configureIsland(){
        boolean on=enabled();
        boolean below=getPreferences(MODE_PRIVATE).getBoolean("belowBar",false);
        AlertDialog.Builder dialog=new AlertDialog.Builder(this).setTitle("Sangam Island");
        if(on)dialog.setNeutralButton(below?"Center in bar":"Move below bar",(d,n)->
            getPreferences(MODE_PRIVATE).edit().putBoolean("belowBar",!below).apply());
        dialog
            .setMessage(on?"Sangam Island is on. Tap the pill to open playback controls. It folds back up after 4 seconds of inactivity. Tap × to hide it until you return to Sangam."
              :"Show Sangam’s track title and controls over other apps while music plays. Android may ask you to select Sangam and allow display over other apps. You can turn this off here anytime.")
            .setNegativeButton("Cancel",null)
            .setPositiveButton(on?"Turn off":"Turn on",(d,n)->{
                if(on){enable(false);return;}
                if(Settings.canDrawOverlays(this)){enable(true);return;}
                requesting=true;
                try{
                    startActivity(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION,Uri.parse("package:"+getPackageName())));
                }catch(RuntimeException e){
                    requesting=false;
                    Toast.makeText(this,"Allow Display over other apps for Sangam in Settings.",Toast.LENGTH_LONG).show();
                }
            }).show();
    }
    @Override protected void onResume(){
        super.onResume();
        away=false;
        dismissed=false;
        hideIsland();
        if(requesting){
            requesting=false;
            boolean allowed=Settings.canDrawOverlays(this);
            enable(allowed);
            Toast.makeText(this,allowed?"Sangam Island enabled":"Sangam Island is off",Toast.LENGTH_SHORT).show();
        }else if(web!=null)web.evaluateJavascript("window.dispatchEvent(new Event('islandchange'))",null);
    }
    @Override protected void onStop(){
        super.onStop();
        away=true;
        if(!isFinishing()&&!requesting&&callback==null&&playing&&enabled())showIsland();
    }
    @Override protected void onDestroy(){
        away=false;
        hideIsland();
        ((FrameLayout)web.getParent()).removeView(web);
        web.destroy();
        super.onDestroy();
    }
    private int dp(float value){return Math.round(getResources().getDisplayMetrics().density*value);}
    private final class RecordView extends View{
        final Paint pen=new Paint(Paint.ANTI_ALIAS_FLAG);
        RecordView(){super(MainActivity.this);}
        @Override protected void onDraw(Canvas c){
            float x=getWidth()/2f,y=getHeight()/2f;
            pen.setColor(0xff28203e);c.drawCircle(x,y,dp(16),pen);
            pen.setStyle(Paint.Style.STROKE);pen.setStrokeWidth(dp(1));pen.setColor(0xff68599b);
            for(int i=10;i<=15;i+=3)c.drawCircle(x,y,dp(i),pen);
            pen.setStyle(Paint.Style.FILL);pen.setColor(0xff9e89ff);c.drawCircle(x,y,dp(8),pen);
            pen.setColor(Color.BLACK);c.drawCircle(x,y,dp(2),pen);
        }
    }
    private final class WaveView extends View{
        final Paint pen=new Paint(Paint.ANTI_ALIAS_FLAG);
        WaveView(){super(MainActivity.this);pen.setColor(0xffb09fff);}
        @Override protected void onDraw(Canvas c){
            float y=getHeight()/2f;
            for(int i=0;i<5;i++){
                float h=playing?dp(3+7*Math.abs((float)Math.sin(android.os.SystemClock.uptimeMillis()*.006+i*1.1))):dp(2);
                c.drawRoundRect(dp(i*5),y-h,dp(i*5+3),y+h,dp(2),dp(2),pen);
            }
            if(playing)postInvalidateDelayed(50);
        }
    }
    private TextView line(int size,int color){
        TextView t=new TextView(this);
        t.setSingleLine(true);t.setEllipsize(TextUtils.TruncateAt.END);
        t.setTextSize(size);t.setTextColor(color);return t;
    }
    private ImageButton control(int icon,String name,View.OnClickListener action){
        ImageButton b=new ImageButton(this);
        b.setImageResource(icon);b.setColorFilter(Color.WHITE);b.setBackgroundColor(Color.TRANSPARENT);
        b.setContentDescription(name);b.setOnClickListener(action);
        b.setPadding(dp(9),dp(9),dp(9),dp(9));
        b.setScaleType(ImageView.ScaleType.FIT_CENTER);return b;
    }
    private void sendControl(String command){
        web.evaluateJavascript("window.dispatchEvent(new CustomEvent('islandcontrol',{detail:'"+command+"'}))",null);
    }
    private final class IslandWindow extends FrameLayout {
        private final IslandMotion motion = new IslandMotion();
        private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final RectF rect = new RectF();
        private final float density = getResources().getDisplayMetrics().density;
        private final int wide = Math.min(dp(268),getResources().getDisplayMetrics().widthPixels-dp(16));
        private final LinearLayout player, compact;
        private final WindowManager.LayoutParams params;
        private final Runnable timeout = () -> transition(false);
        private android.animation.ValueAnimator animation;
        private final WaveView miniWave;
        private boolean touching;
        private float progress;
        private final Shader glass = new LinearGradient(0,0,0,1,
            new int[]{0xf05f547f,0xe52b2547,0xe5181529,0xe732294d},new float[]{0,.32f,.76f,1},Shader.TileMode.CLAMP);
        private final Shader rim = new LinearGradient(0,0,1,1,
            new int[]{0xf7faf6ff,0x44897dcb,0x9fd1bfff},null,Shader.TileMode.CLAMP);
        private final Matrix matrix = new Matrix();

        private final WebView surface;
        private boolean ready;
        private final class Controls {
            @JavascriptInterface public void command(String name){
                runOnUiThread(()->{
                    if(island!=IslandWindow.this || isDestroyed())return;
                    switch(name){
                        case "load": syncSong();break;
                        case "ready":
                            syncSong();
                            surface.postVisualStateCallback(1,new WebView.VisualStateCallback(){
                                @Override public void onComplete(long id){
                                    if(island==IslandWindow.this){ready=true;render(progress);}
                                }
                            });
                            break;
                        case "open": if(!expanded && animation==null)transition(true);break;
                        case "collapse": if(expanded && animation==null)transition(false);break;
                        case "hide": if(!expanded||animation!=null)break;dismissed=true;hideIsland();break;
                        case "previous":
                        case "toggle":
                        case "next": if(expanded && animation==null){schedule();sendControl(name);} break;
                    }
                });
            }
        }
        private void syncSong(){
            String args=org.json.JSONObject.quote(title)+","+org.json.JSONObject.quote(artist)+","+playing+","+artwork;
            surface.evaluateJavascript("window.updateSong && window.updateSong("+args+")",null);
        }
        IslandWindow() {
            super(MainActivity.this);
            setWillNotDraw(false);
            params=new WindowManager.LayoutParams(dp(66),dp(32),
                WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE|WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL,
                PixelFormat.TRANSLUCENT);
            params.gravity=Gravity.TOP|Gravity.CENTER_HORIZONTAL;
            // Request the status-bar center only when it is clear of the camera.
            // Never move into the cutout or use privileged system window types.
            params.y=dp(2);
            if(Build.VERSION.SDK_INT>=30 && !getPreferences(MODE_PRIVATE).getBoolean("belowBar",false)){
                WindowMetrics metrics=getWindowManager().getCurrentWindowMetrics();
                WindowInsets insets=metrics.getWindowInsets();
                int height=insets.getInsetsIgnoringVisibility(WindowInsets.Type.statusBars()).top;
                Rect area=metrics.getBounds();
                boolean clear=height>=dp(22) && height<=dp(52);
                DisplayCutout cutout=insets.getDisplayCutout();
                if(cutout!=null){
                    Rect middle=new Rect(area.centerX()-dp(36),0,area.centerX()+dp(36),height);
                    for(Rect r:cutout.getBoundingRects())if(Rect.intersects(r,middle))clear=false;
                }
                if(clear){
                    params.flags|=WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN;
                    params.setFitInsetsTypes(WindowInsets.Type.navigationBars());
                    params.y=Math.max(0,(height-dp(32))/2);
                }
            }
            params.setTitle("Sangam Island");

            compact=row();
            compact.setScaleX(.66f);compact.setScaleY(.66f);
            compact.addView(new RecordView(),dp(37),dp(38));
            miniWave=new WaveView();
            compact.addView(miniWave,dp(27),dp(32));
            compact.setOnClickListener(v->transition(true));
            addView(compact,new FrameLayout.LayoutParams(dp(66),dp(32),Gravity.TOP|Gravity.CENTER_HORIZONTAL));

            player=new LinearLayout(getContext());
            player.setOrientation(LinearLayout.VERTICAL);
            player.setPadding(dp(9),dp(4),dp(8),dp(5));
            LinearLayout top=row();
            player.addView(top,-1,dp(53));
            top.addView(new RecordView(),dp(45),dp(48));
            LinearLayout text=new LinearLayout(getContext());
            text.setOrientation(LinearLayout.VERTICAL);
            label=line(14,Color.WHITE);label.setTypeface(Typeface.DEFAULT_BOLD);
            subLabel=line(12,0xffd1c8ed);
            text.addView(label);text.addView(subLabel);
            top.addView(text,new LinearLayout.LayoutParams(0,-2,1));
            wave=new WaveView();top.addView(wave,dp(25),dp(28));
            top.addView(control(android.R.drawable.ic_menu_close_clear_cancel,"Hide Sangam Island",v->{
                dismissed=true;hideIsland();
            }),dp(41),dp(44));
            top.setOnClickListener(v->transition(false));
            LinearLayout controls=row();
            controls.addView(control(android.R.drawable.ic_media_previous,"Previous",v->sendControl("previous")),dp(56),dp(44));
            transport=control(android.R.drawable.ic_media_pause,"Pause",v->sendControl("toggle"));
            controls.addView(transport,dp(54),dp(44));
            controls.addView(control(android.R.drawable.ic_media_next,"Next",v->sendControl("next")),dp(56),dp(44));
            for(int i=0;i<3;i++){
                GradientDrawable face=new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM,
                    i==1?new int[]{0xffb0a1ff,0xff6849e4}:new int[]{0x37ffffff,0x0cffffff});
                face.setStroke(dp(1),0x56ffffff);face.setCornerRadius(dp(23));
                View key=controls.getChildAt(i);
                key.setBackground(face);
                ((LinearLayout.LayoutParams)key.getLayoutParams()).setMargins(dp(6),0,dp(6),0);
            }
            player.addView(controls,-1,dp(48));
            FrameLayout.LayoutParams size=new FrameLayout.LayoutParams(wide,dp(112),Gravity.TOP|Gravity.CENTER_HORIZONTAL);
            size.topMargin=dp(31);
            addView(player,size);
            // Only packaged content is allowed. The overlay has no permission or file bridge.
            surface=new WebView(getContext());
            surface.setBackgroundColor(Color.TRANSPARENT);
            surface.setHorizontalScrollBarEnabled(false);
            surface.setVerticalScrollBarEnabled(false);
            surface.setOverScrollMode(OVER_SCROLL_NEVER);
            surface.getSettings().setAllowFileAccess(false);
            surface.getSettings().setAllowContentAccess(false);
            surface.getSettings().setTextZoom(100);
            surface.getSettings().setJavaScriptEnabled(true);
            surface.setWebViewClient(web.getWebViewClient());
            surface.addJavascriptInterface(new Controls(),"IslandControls");
            // Keep both glass faces at stable dimensions and clip to the active one.
            addView(surface,0,new FrameLayout.LayoutParams(wide,dp(143),Gravity.TOP|Gravity.CENTER_HORIZONTAL));
            surface.loadUrl("https://appassets.androidplatform.net/island.html");
            render(0);
        }
        private LinearLayout row(){
            LinearLayout result=new LinearLayout(getContext());
            result.setGravity(Gravity.CENTER);
            return result;
        }
        private void schedule(){
            removeCallbacks(timeout);
            if(expanded&&!touching&&island==this)postDelayed(timeout,IslandMotion.IDLE_MS);
        }
        @Override public boolean dispatchTouchEvent(MotionEvent event){
            int action=event.getActionMasked();
            if(action==MotionEvent.ACTION_DOWN){
                touching=true;
                removeCallbacks(timeout);
            }
            boolean handled=super.dispatchTouchEvent(event);
            if(action==MotionEvent.ACTION_UP||action==MotionEvent.ACTION_CANCEL){
                touching=false;
                schedule();
            }
            return handled;
        }
        private void resize(boolean large){
            params.width=large?wide:dp(66);
            params.height=dp(large?143:32);
            try{getWindowManager().updateViewLayout(this,params);}
            catch(RuntimeException e){hideIsland();}
        }
        private void transition(boolean open){
            if(island!=this)return;
            expanded=open;
            removeCallbacks(timeout);
            cancelMotion();
            if(open)resize(true);
            if(island!=this)return;
            float end=open?1:0;
            animation=android.animation.ValueAnimator.ofFloat(progress,end);
            animation.setDuration(Math.round(IslandMotion.DURATION_MS*Math.abs(end-progress)));
            animation.setInterpolator(new android.view.animation.LinearInterpolator());
            animation.addUpdateListener(a->render((float)a.getAnimatedValue()));
            animation.addListener(new android.animation.AnimatorListenerAdapter(){
                @Override public void onAnimationEnd(android.animation.Animator a){
                    animation=null;
                    if(island!=IslandWindow.this)return;
                    if(!expanded)resize(false);
                    else schedule();
                }
            });
            animation.start();
        }
        private void cancelMotion(){
            if(animation!=null){
                animation.removeAllListeners();
                animation.cancel();
                animation=null;
            }
        }
        void release(){
            ready=false;
            removeView(surface);
            surface.destroy();
            removeCallbacks(timeout);
            cancelMotion();
        }
        private void render(float value){
            progress=value;
            motion.sample(value,wide/density);
            if(ready){
                compact.setVisibility(INVISIBLE);
                player.setVisibility(INVISIBLE);
                boolean small=value<.5f;
                int mid=small?16:87;
                surface.setClipBounds(new Rect(0,small?0:dp(31),wide,small?dp(31):dp(143)));
                surface.setTranslationY((motion.centerY-mid)*density);
                surface.setAlpha(small?motion.compactAlpha:motion.playerAlpha);
                invalidate();
                return;
            }
            surface.setAlpha(.01f);
            compact.setAlpha(motion.compactAlpha);
            compact.setVisibility(motion.compactAlpha>0?VISIBLE:INVISIBLE);
            compact.setTranslationY((motion.centerY-16)*density);
            player.setAlpha(motion.playerAlpha);
            player.setVisibility(motion.playerAlpha>0?VISIBLE:INVISIBLE);
            float scale=.82f+.18f*motion.playerAlpha;
            player.setScaleX(scale);player.setScaleY(scale);
            player.setTranslationY((motion.centerY-87)*density);
            invalidate();
        }
        @Override protected void onDraw(Canvas canvas){
            if(ready && (progress==0f||progress==1f))return;
            float x=getWidth()/2f,y=motion.centerY*density;
            float w=motion.width*density/2,h=motion.height*density/2;
            rect.set(x-w+1,y-h+1,x+w-1,y+h-1);
            float r=motion.radius*density;
            matrix.setScale(rect.width(),rect.height());
            matrix.postTranslate(rect.left,rect.top);
            glass.setLocalMatrix(matrix);rim.setLocalMatrix(matrix);
            paint.setStyle(Paint.Style.FILL);
            paint.setShader(glass);
            canvas.drawRoundRect(rect,r,r,paint);
            paint.setShader(rim);
            paint.setStyle(Paint.Style.STROKE);paint.setStrokeWidth(density);
            canvas.drawRoundRect(rect,r,r,paint);
        }
    }

    private void showIsland(){
        if(!enabled()||isFinishing()||isDestroyed())return;
        if(island==null){
            island=new IslandWindow();
            try{getWindowManager().addView(island,island.params);}
            catch(RuntimeException e){hideIsland();return;}
        }
        if(island.ready)island.syncSong();
        island.compact.setContentDescription("Open Sangam Island, "+title+", "+artist);
        label.setText(title);subLabel.setText(artist);
        wave.invalidate();island.miniWave.invalidate();
        transport.setImageResource(playing?android.R.drawable.ic_media_pause:android.R.drawable.ic_media_play);
        transport.setContentDescription(playing?"Pause":"Play");
    }
    private void hideIsland(){
        if(island==null)return;
        island.release();
        try{getWindowManager().removeViewImmediate(island);}catch(IllegalArgumentException ignored){}
        island=null;label=null;subLabel=null;transport=null;wave=null;expanded=false;
    }
}
